/* Play: games made of the same dots as everything else. This file has the drawing, the sound and the menu.
   The games are in games.js and holdem.js. A game is an object: step(dt), draw(), and any of key, down, up, hands, taps, end.
   The world is in metres: x right, y up, and you look along -z when you start. */
const PLAY=(()=>{
const TAU=Math.PI*2,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>(k=lim(k,0,1),k*k*(3-2*k)),near=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(a[0],a[1],a[2]),
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]};
const seeded=k=>()=>(k=k*16807%2147483647)/2147483647,FIB=n=>Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)]});

/* ---------- drawing ---------- */
const CAP=46000,D=new Float32Array(CAP*8),TCAP=60000,TR=new Float32Array(TCAP);let n=0,tn=0,G=null,clouds=new Map();
const cam={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,f:800,fog:0,bg:[0,0,0]};
// one dot: where, how big (metres, or below 0 for points on the screen), its colour, and how much of the colour shows
function dot(x,y,z,s,c,k=1){if(n>=CAP)return;const j=n++*8;D[j]=x;D[j+1]=y;D[j+2]=z;D[j+3]=s;D[j+4]=c[0];D[j+5]=c[1];D[j+6]=c[2];D[j+7]=k}
// a face you cannot see through
const tri=(a,b,c)=>{if(tn+9>TCAP)return;TR.set(a,tn);TR.set(b,tn+3);TR.set(c,tn+6);tn+=9},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
const VIEW=`uniform vec3 eye;uniform vec2 rot,res;uniform float roll,f,dpr,fog;uniform vec3 bg;
vec3 view(vec3 w){vec3 q=w-eye;float k=cos(rot.x),e=sin(rot.x);q=vec3(q.x*k+q.z*e,q.y,q.z*k-q.x*e);k=cos(rot.y);e=sin(rot.y);q=vec3(q.x,q.y*k+q.z*e,q.z*k-q.y*e);k=cos(roll);e=sin(roll);return vec3(q.x*k-q.y*e,q.x*e+q.y*k,q.z);}
vec4 clip(vec3 q){return vec4(q.x*f*2./res.x,q.y*f*2./res.y,-q.z-.2,-q.z);}`;
// the dunes. the same sums are done here and on the graphics chip, so your feet and the picture agree
const du=t=>{const s=.5+.5*Math.sin(t+.55*Math.sin(t));return s*s},dune=(x,z)=>{const w=Math.sin(z*.011)*1.7+Math.sin(x*.007+z*.004)*1.3;return 11*du(x*.021+z*.012+w)+5*du(z*.034-x*.013+Math.sin(x*.017)*1.4)+.7*Math.sin(x*.09+z*.05+Math.sin(z*.06))};
const DUNE=`float du(float t){float s=.5+.5*sin(t+.55*sin(t));return s*s;}
float dune(vec2 p){float w=sin(p.y*.011)*1.7+sin(p.x*.007+p.y*.004)*1.3;return 11.*du(p.x*.021+p.y*.012+w)+5.*du(p.y*.034-p.x*.013+sin(p.x*.017)*1.4)+.7*sin(p.x*.09+p.y*.05+sin(p.y*.06));}`;
function make(vs,fs){const sh=(k,x)=>{const s=gl.createShader(k);gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;'+x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);const o={};return{p,u:new Proxy({},{get:(_,k)=>o[k]??=gl.getUniformLocation(p,k)}),v:gl.createVertexArray()}}
const ROUND='in vec3 col;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;o=vec4(col,1.);}';
const feed=(g,buf,L,step)=>{gl.bindVertexArray(g.v);gl.bindBuffer(gl.ARRAY_BUFFER,buf);let o=0;for(const [k,c] of L){const l=gl.getAttribLocation(g.p,k);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,step,o)}o+=c*4}};
function ready(){if(G)return;G={};
 G.dots=make(VIEW+`in vec4 p;in vec4 c;uniform vec4 mo;uniform float least;out vec3 col;void main(){if(f<.5){gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,p.z,1.);gl_PointSize=abs(p.w)*dpr;col=mix(bg,c.rgb,c.a);return;}
  vec3 q=view(p.xyz*mo.w+mo.xyz);gl_Position=clip(q);float w=max(-q.z,.05);gl_PointSize=p.w<0.?-p.w*dpr:clamp(p.w*mo.w*f/w,least,26.)*dpr;col=mix(bg,c.rgb,c.a*exp(-w*fog)*(p.w<0.?1.:clamp(.35+p.w*mo.w*f/w/least*.65,.35,1.)));}`,ROUND);
 G.db=gl.createBuffer();feed(G.dots,G.db,[['p',4],['c',4]],32);gl.bufferData(gl.ARRAY_BUFFER,D.byteLength,gl.DYNAMIC_DRAW);
 G.face=make(VIEW+'in vec3 p;uniform vec4 mo;void main(){gl_Position=clip(view(p*mo.w+mo.xyz));}','uniform vec3 paint;out vec4 o;void main(){o=vec4(paint,1.);}');
 G.tb=gl.createBuffer();feed(G.face,G.tb,[['p',3]],12);gl.bufferData(gl.ARRAY_BUFFER,TR.byteLength,gl.DYNAMIC_DRAW);
 G.sand=make(VIEW+DUNE+`uniform ivec2 at;uniform float st;uniform int nn,solid;uniform vec3 sun,tint,deep;uniform float far,close,flash;out vec3 col;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){ivec2 c=at+ivec2(gl_VertexID%nn,gl_VertexID/nn);vec2 id=vec2(((c%4096)+4096)%4096),g=vec2(c)*st;if(solid==0)g+=(vec2(hash(id),hash(id+7.))-.5)*st*.9;
 float h=dune(g);vec3 q=view(vec3(g.x,h-(solid==1?.35:0.),g.y));gl_Position=clip(q);float w=max(-q.z,.05),l=length(q);if(solid==1){float a=max(dot(normalize(vec3(h-dune(g+vec2(2.,0.)),2.,h-dune(g+vec2(0.,2.)))),sun),0.);col=mix(bg,deep,(.03+.34*a*a+flash*.2)*exp(-l*fog*1.4)*(1.-smoothstep(far*.7,far,l)));return;}
 if(l<close||l>far){gl_Position=vec4(9.);return;}
 vec3 nr=normalize(vec3(h-dune(g+vec2(1.2,0.)),1.2,h-dune(g+vec2(0.,1.2))));float d=max(dot(nr,sun),0.),rip=.5+.5*sin(g.x*1.3+g.y*2.1+sin(g.x*.21)*3.);
 float v=(.2+1.7*d*d+.4*rip*d)*(.55+.75*hash(id+3.))*exp(-l*fog)*(1.-smoothstep(far*.8,far,l))+flash*.22*d;col=mix(bg,mix(deep,tint,clamp(v*1.15,0.,1.)),clamp(v*1.25,0.,1.));gl_PointSize=clamp(st*.075*f/w,1.2,3.)*dpr;}`,'uniform int solid;in vec3 col;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;if(solid==0&&dot(q,q)>.25)discard;o=vec4(col,1.);}');
 G.grid=nn=>{const I=new Uint32Array((nn-1)*(nn-1)*6);let j=0;for(let b=0;b<nn-1;b++)for(let a=0;a<nn-1;a++){const i=b*nn+a;I.set([i,i+1,i+nn,i+1,i+nn+1,i+nn],j);j+=6}return I};
 gl.bindVertexArray(G.sand.v);G.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.ib);const I=G.grid(FAR_N);G.in=I.length;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW)}
const FAR_N=190;
function use(g){const u=g.u;gl.useProgram(g.p);gl.bindVertexArray(g.v);gl.uniform3f(u.eye,cam.x,cam.y,cam.z);gl.uniform2f(u.rot,cam.yaw,cam.pitch);gl.uniform2f(u.res,W,H);gl.uniform1f(u.roll,cam.roll);gl.uniform1f(u.f,cam.f);gl.uniform1f(u.dpr,cv.width/W);gl.uniform1f(u.fog,cam.fog);gl.uniform3fv(u.bg,cam.bg);return u}
function sand(o){const u=use(G.sand),lay=(nn,st,solid,close,far)=>{gl.uniform2i(u.at,Math.round(cam.x/st)-(nn>>1),Math.round(cam.z/st)-(nn>>1));gl.uniform1f(u.st,st);gl.uniform1i(u.nn,nn);gl.uniform1i(u.solid,solid);gl.uniform1f(u.close,close);gl.uniform1f(u.far,far)};
 gl.uniform3fv(u.sun,o.sun);gl.uniform3fv(u.tint,o.tint);gl.uniform3fv(u.deep,o.deep);gl.uniform1f(u.flash,o.flash||0);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);lay(FAR_N,4.5,1,0,400);gl.drawElements(gl.TRIANGLES,G.in,gl.UNSIGNED_INT,0);gl.disable(gl.POLYGON_OFFSET_FILL);
 lay(260,3.1,0,52,400);gl.drawArrays(gl.POINTS,0,67600);lay(210,.62,0,0,60);gl.drawArrays(gl.POINTS,0,44100)}
// a cloud of dots that never changes is kept on the graphics chip: [x,y,z,size,r,g,b,how much], and the faces behind it
function cloud(id,build){let c=clouds.get(id);if(c)return c;const [pts,faces]=build(),v=gl.createVertexArray(),b=gl.createBuffer(),d=new Float32Array(pts.flat());feed({v,p:G.dots.p},b,[['p',4],['c',4]],32);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);c={v,n:pts.length};
 if(faces){const w=gl.createVertexArray(),e=gl.createBuffer(),q=new Float32Array(faces.flat(2));feed({v:w,p:G.face.p},e,[['p',3]],12);gl.bufferData(gl.ARRAY_BUFFER,q,gl.STATIC_DRAW);c.fv=w;c.fn=q.length/3}clouds.set(id,c);return c}
// put stored clouds in the world. L: [cloud, x, y, z, scale]
function place_(L,paint=cam.bg){let u=use(G.face);gl.uniform3fv(u.paint,paint);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,4);for(const [c,x,y,z,s] of L)if(c.fv){gl.bindVertexArray(c.fv);gl.uniform4f(u.mo,x,y,z,s);gl.drawArrays(gl.TRIANGLES,0,c.fn)}gl.disable(gl.POLYGON_OFFSET_FILL);
 u=use(G.dots);gl.uniform1f(u.least,1.3);for(const [c,x,y,z,s] of L){gl.bindVertexArray(c.v);gl.uniform4f(u.mo,x,y,z,s);gl.drawArrays(gl.POINTS,0,c.n)}}
// everything put down with dot() and tri() since the last time
function flush(least=1.5,paint=cam.bg){if(tn){const u=use(G.face);gl.uniform3fv(u.paint,paint);gl.uniform4f(u.mo,0,0,0,1);gl.bindBuffer(gl.ARRAY_BUFFER,G.tb);gl.bufferSubData(gl.ARRAY_BUFFER,0,TR.subarray(0,tn));gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,4);gl.drawArrays(gl.TRIANGLES,0,tn/3);gl.disable(gl.POLYGON_OFFSET_FILL);tn=0}
 if(n){const u=use(G.dots);gl.uniform4f(u.mo,0,0,0,1);gl.uniform1f(u.least,least);gl.bindBuffer(gl.ARRAY_BUFFER,G.db);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,n*8));gl.drawArrays(gl.POINTS,0,n);n=0}}
const aim=(e,to)=>{const d=V.norm(V.sub(to,e));cam.x=e[0];cam.y=e[1];cam.z=e[2];cam.yaw=Math.atan2(d[0],-d[2]);cam.pitch=Math.asin(lim(d[1],-1,1))};
// a place on the screen, as a direction in the world
function ray(x,y){const a=[(x-W/2)/cam.f,-(y-H/2)/cam.f,-1];let c=Math.cos(cam.pitch),s=Math.sin(cam.pitch);const Y=a[1]*c-a[2]*s,z=a[1]*s+a[2]*c;c=Math.cos(cam.yaw);s=Math.sin(cam.yaw);return V.norm([a[0]*c-z*s,Y,z*c+a[0]*s])}
// and back: a place in the world, on the screen
function see(p){let x=p[0]-cam.x,y=p[1]-cam.y,z=p[2]-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);[x,z]=[x*c+z*s,z*c-x*s];c=Math.cos(cam.pitch);s=Math.sin(cam.pitch);[y,z]=[y*c+z*s,z*c-y*s];c=Math.cos(cam.roll);s=Math.sin(cam.roll);[x,y]=[x*c-y*s,x*s+y*c];return z>-.05?null:[W/2-x/z*cam.f,H/2+y/z*cam.f,-z]}
// a round limb between two places, only the side you can see
const SEED=(r=>Float32Array.from({length:4096},r))(seeded(77));
function tube(a,b,ra,rb,m,c,k=1,s=.03,L=[.4,.75,.5]){const T=V.norm(V.sub(b,a)),X=V.norm(V.cross(T,Math.abs(T[1])<.9?[0,1,0]:[1,0,0])),Y=V.cross(T,X),l=V.len(V.sub(b,a));for(let i=0;i<m;i++){const f=(i+.5)/m,g=i*2.39996,r=mix(ra,rb,f)*(f<.06?Math.sqrt(f/.06):f>.94?Math.sqrt((1-f)/.06):1),C=Math.cos(g),S=Math.sin(g),N_=[X[0]*C+Y[0]*S,X[1]*C+Y[1]*S,X[2]*C+Y[2]*S],p=[a[0]+T[0]*l*f+N_[0]*r,a[1]+T[1]*l*f+N_[1]*r,a[2]+T[2]*l*f+N_[2]*r];if(N_[0]*(cam.x-p[0])+N_[1]*(cam.y-p[1])+N_[2]*(cam.z-p[2])<0)continue;dot(p[0],p[1],p[2],s,c,k*(.3+.7*Math.max(0,V.dot(N_,L))))}}
function orb(p,r,m,c,k=1,s=.03,L=[.4,.75,.5]){for(let i=0;i<m;i++){const y=1-2*(i+.5)/m,q=Math.sqrt(1-y*y),a=i*2.39996,x=q*Math.cos(a),z=q*Math.sin(a);if(x*(cam.x-p[0]-x*r)+y*(cam.y-p[1]-y*r)+z*(cam.z-p[2]-z*r)<0)continue;dot(p[0]+x*r,p[1]+y*r,p[2]+z*r,s,c,k*(.3+.7*Math.max(0,x*L[0]+y*L[1]+z*L[2])))}}
// a person, from where the joints are: feet, hips, chest, head, hands. knees and elbows find their own place
const bend=(a,b,l,out)=>{const m=V.mix(a,b,.5),d=V.len(V.sub(a,b))/2,h=Math.sqrt(Math.max(0,l*l-d*d));return V.add(m,V.norm(out),h)};
function man(j,c,k=1,s=.03,z=1){const {hip,chest,head,hands:h,feet:f,fwd,side}=j,u=z*1;for(const i of[0,1]){const q=i?1:-1,H_=V.add(hip,side,.11*u*q),S_=V.add(chest,side,.2*u*q),K=bend(H_,f[i],.47*u,fwd),E=bend(S_,h[i],.33*u,V.add([0,-1,0],side,.5*q));tube(H_,K,.085*u,.062*u,60,c,k,s);tube(K,f[i],.06*u,.042*u,50,c,k*.9,s);tube(S_,E,.058*u,.045*u,42,c,k,s);tube(E,h[i],.045*u,.034*u,42,c,k,s);orb(h[i],.05*u,20,c,k*1.1,s)}tube(hip,chest,.15*u,.2*u,130,c,k*.85,s);tube(chest,V.add(chest,V.sub(head,chest),.6),.09*u,.06*u,24,c,k,s);orb(head,.115*u,80,c,k*1.05,s)}
// bits that fly off, fall and fade
let bits_=[];const bit=(p,v,c,o={})=>{if(bits_.length<3200)bits_.push({p:[...p],v:[...v],c,t:0,l:o.l||1,s:o.s||.12,g:o.g??-9,k:o.k||1,d:o.d??.6})};
function bitsStep(dt){let j=0;for(const b of bits_){b.t+=dt;if(b.t>b.l)continue;b.v[1]+=b.g*dt;const e=Math.exp(-b.d*dt);for(let i=0;i<3;i++){b.v[i]*=e;b.p[i]+=b.v[i]*dt}bits_[j++]=b}bits_.length=j}
const bitsDraw=()=>{for(const b of bits_){const k=1-b.t/b.l;dot(b.p[0],b.p[1],b.p[2],b.s,b.c,b.k*k)}};
const burst=(p,m,v,c,o)=>{for(let i=0;i<m;i++){const y=1-2*Math.random(),r=Math.sqrt(1-y*y),a=Math.random()*TAU,s=v*(.3+.7*Math.random());bit(p,[r*Math.cos(a)*s,y*s,r*Math.sin(a)*s],c,{...o,l:(o?.l||1)*(.5+.5*Math.random())})}};

/* ---------- sound: made here, no files ---------- */
let ac=null,out=null,hiss=null;const quiet=()=>!!(st?.play?.mute||localStorage.quiet);
function sound(){if(!ac){const A_=window.AudioContext||window.webkitAudioContext;if(!A_)return null;ac=new A_({latencyHint:'interactive'});out=ac.createGain();const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.002;c.release.value=.12;out.connect(c);c.connect(ac.destination);hiss=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state!=='running')ac.resume().catch(()=>{});out.gain.value=quiet()?0:.8;return ac}
const env=(t,v,l,a=.002)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);g.connect(out);return g};
const tone=(t,f0,f1,l,v,type='sine',a)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(10,f1),t+l);o.connect(env(t,v,l,a));o.start(t);o.stop(t+l+.1)};
const rush=(t,l,v,type,f,q=.7,a)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(env(t,v,l,a));s.start(t,Math.random());s.stop(t+l+.15)};
// a sound that goes on until the game ends. to(volume, pitch) changes it smoothly
let going=[];function hum_(type,f,q=.8){if(!ac)return{to(){}};const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start();going.push(s);return{to(v,f2){g.gain.setTargetAtTime(v,ac.currentTime,.12);if(f2)b.frequency.setTargetAtTime(f2,ac.currentTime,.12)}}}
const hush=()=>{for(const s of going)try{s.stop()}catch{}going=[]};
const sfx=(f)=>{if(ac&&!quiet())f(ac.currentTime)};

/* ---------- the menu, and starting and leaving a game ---------- */
const GAMES={worm:{name:'Worm rider',line:'Hook a sandworm, stay on its back and steer it through the storm',keys:'Space hooks and holds it up. Left and right steer'},swing:{name:'Web swing',line:'A line from each hand, between rocks the size of buildings',keys:'Left and right mouse button, one line each. Hold to swing, let go to fly'},drums:{name:'Desk drums',line:'Tap your desk and it is a drum kit. Tap a beat and it loops',keys:''},buzzer:{name:'Buzzer beater',line:'Down one, five seconds left, and the ball is yours',keys:'Flick the mouse up and let go. Or hold Space and let go on the mark'},poker:{name:"Texas Hold'em",line:'No limit, against four regulars who all lie differently',keys:''}},ORDER=Object.keys(GAMES);
let g=null,id='',pick='worm',msg=null,end_=null,paused=false,T_=0;
const mine=()=>st.play??={},best=k=>mine().best?.[k]||0,record=(k,v)=>{const b=mine().best??={},was=b[k]||0;if(v>was){b[k]=v;saveState()}return v>was&&was>0};
const set=(q,x)=>{const e=document.getElementById(q);if(e&&e.textContent!==x)e.textContent=x};
const note=(a,b='',s=2.2)=>{msg={a,b,t:s};set('pa',a);set('pb',b);$('#pn')?.classList.add('on')};
// it is over: what you got, and one button to go again
function over(title,line){if(end_)return;end_={title,line};msg=null;panel(true)}
function play(k,o={}){if(!GAMES[k])return'';if(place!=='play'){if(g)stop();go('play')}else if(g)stop();pick=k;id=k;end_=msg=null;paused=false;T_=0;bits_=[];n=tn=0;sound();ears&&k==='drums'&&hear(false);
 if(k==='poker')HOLDEM.open();else g=MADE[k](o);if(hOn)H2=[];document.activeElement?.blur?.();panel();wake();return GAMES[k].name}
function stop(){if(id==='poker')HOLDEM.close();g?.end?.();g=null;id='';hush();bits_=[];end_=msg=null;paused=false;cam.roll=0}
function leave(){if(!id)return;stop()}
const back=()=>{stop();panel()},again=o=>{const k=id;if(!k||k==='poker')return;g?.end?.();hush();bits_=[];end_=msg=null;g=MADE[k]({again:true,...o});panel(true);wake()};
const FIG={};// each game as a small world of dots. made once
const figure=k=>FIG[k]??=(()=>{const o=[],R=seeded(5),F=FIB(700);
 if(k==='worm'){for(let i=0;i<70;i++){const f=i/69,a=Math.PI*(1.06-f*.98),x=Math.cos(a)*.78,y=-Math.sin(a)*.92+.42,r=.2*Math.min(1,.55+f*1.4)*(f>.94?.92:1),seg=(f*17)%1,t=[-Math.sin(a),-Math.cos(a)];for(let j=0;j<22;j++){const g=j/22*TAU+i*.4;o.push([x+(-t[1])*Math.cos(g)*r*(1+.1*seg),y+t[0]*Math.cos(g)*r*(1+.1*seg),Math.sin(g)*r,seg<.16?.25:.55+.45*seg,1])}}for(let i=0;i<420;i++){const a=i*2.39996,r=Math.sqrt(i/420)*1.15;o.push([Math.cos(a)*r,.5+.05*Math.sin(r*9+a*2),Math.sin(a)*r,.4,.8])}for(let i=0;i<60;i++){const a=i/60*TAU;o.push([.77+Math.cos(a)*.03,.34+Math.sin(a)*.12,Math.sin(a*2)*.11,2,1])}}
 if(k==='swing'){for(const [x,y,z,r,m] of[[-.72,-.34,0,.34,360],[.62,-.6,-.2,.28,280],[.86,.34,.3,.2,170],[-.2,.72,-.5,.16,120]])for(const q of FIB(m)){const w=r*(1+.16*Math.sin(q[0]*5+x*9)+.12*Math.sin(q[1]*7+q[2]*4));o.push([x+q[0]*w,y+q[1]*w*1.15,z+q[2]*w,.45+.5*Math.max(0,-q[1]*.7+q[0]*.4),1])}for(let i=0;i<90;i++){const f=i/89;o.push([mix(-.5,.1,f),mix(-.2,.28,f),0,1,.9])}for(let i=0;i<70;i++){const f=i/69,a=Math.PI*(.15+f*.7);o.push([Math.cos(a)*.62-.02,.28-.62+Math.sin(a)*.62,0,.5,.7])}for(const q of FIB(50))o.push([.1+q[0]*.05,.3+q[1]*.08,q[2]*.05,2,1])}
 if(k==='drums'){const drum=(x,y,z,r,h,v)=>{for(let i=0;i<Math.round(r*620);i++){const a=i*2.39996,q=Math.sqrt(i/(r*620))*r;o.push([x+Math.cos(a)*q,y,z+Math.sin(a)*q,v,1])}for(let j=0;j<5;j++)for(let i=0;i<Math.round(r*110);i++){const a=i/(r*110)*TAU+j;o.push([x+Math.cos(a)*r,y+h*(j/4),z+Math.sin(a)*r,j%4?.4:.9,.9])}};drum(-.42,-.05,.3,.3,.2,.75);drum(.5,.02,.25,.34,.42,.6);drum(-.2,-.42,-.3,.24,.2,.8);drum(.3,-.42,-.3,.26,.2,.7);drum(-.86,-.62,-.05,.32,.02,1);drum(.9,-.72,-.1,.36,.02,.95);for(let i=0;i<60;i++){const a=i/60*TAU;o.push([-.42+Math.cos(a)*.16,-.06,.3+Math.sin(a)*.16,2,1])}}
 if(k==='buzzer'){for(let i=0;i<150;i++){const a=i/150*TAU;o.push([Math.cos(a)*.5,-.12,Math.sin(a)*.5,2,1.2])}for(let j=0;j<24;j++)for(let i=0;i<9;i++){const f=i/8,a=(j+(i%2)*.5)/24*TAU,r=.5-.24*f+.05*f*f;o.push([Math.cos(a)*r,-.12+f*.72,Math.sin(a)*r,.55,.8])}for(const q of F.slice(0,700)){const seam=Math.min(Math.abs(q[0]),Math.abs(q[1]),Math.abs(Math.hypot(q[0]-.9,q[1])-.75))<.05;o.push([q[0]*.29,-.66+q[1]*.29,q[2]*.29,seam?.2:.95,1])}}
 if(k==='poker'){for(let i=0;i<1500;i++){const x=(R()*2-1),y=(R()*2-1);const X=Math.abs(x),t=-y,in_=t<.98&&t>-.35&&(t>.05?X<.9*(1-(t-.05)/.95)**.8*.98:Math.hypot(X-.42,t+.02)<.42)||t<=-.1&&t>-.95&&X<.05+.3*Math.max(0,(-t-.55)/.4)**2;if(in_)for(const z of[-.07,.07])o.push([x*.8,y*.8,z,z>0?.95:.5,1])}}return o})();
function menu_(){const G_=GAMES[pick],R=Math.min(H*.2,W*.2,210),cx=W/2,cy=Math.max(R*1.25+40,H*.37),b=best(pick),p=pick==='poker'?HOLDEM.best():b?{worm:`Best ride ${b.toLocaleString()} m`,swing:`Best flight ${b.toLocaleString()} m`,buzzer:`Best run ${many(b,'shot')} in a row`,drums:''}[pick]||'':'';after=()=>{marks=[]};
 return{sig:'menu'+pick,all:true,pts:figure(pick).map(q=>[q[0]*R,q[1]*R,Math.max(1.4,R*.0135)*q[4],q[3],undefined,0,2,q[2]*R,cx,cy,pick==='poker'||pick==='worm'||pick==='swing'?100:.4,R*1.1]),
  html:`<section class="thing playm" style="top:${Math.round(cy+R*1.25)}px"><h1>${esc(G_.name)}</h1><p>${esc(G_.line)}${p?`<br>${esc(p)}`:''}</p>${acts(btn('p_go',pick,pick==='poker'?'Sit down':'Play','btn'))}<div class="modes">${ORDER.map(k=>`<button data-a="p_pick" data-id="${k}"${k===pick?' class="on"':''}>${esc(GAMES[k].name)}</button>`).join('')}</div></section>`}}
function view(){if(id==='poker')return HOLDEM.view();if(!g)return menu_();after=()=>{marks=[]};const E=end_,m=msg;
 return{sig:'in'+id,all:true,bare:true,pts:[],html:`<div class="arena ${id}"></div><div class="hud"><b id="p1"></b><span id="p2"></span></div><div class="tools far play"><div>${[...(g.tools?.()||[]),...(id==='drums'?[]:[['p_hands',hOn?'Hands off':'Use my hands']]),['p_mute',mine().mute?'Sound on':'Sound off'],['p_back','All games']].map(([a,x,q=''])=>btn(a,q,x)).join('')}</div></div>
  <div id="pn" class="pnote${m||E?' on':''}${E?' end':''}">${E?`<h1>${esc(E.title)}</h1><p>${esc(E.line)}</p>${acts(btn('p_again','','Again','btn'),btn('p_back','','All games'))}`:`<b id="pa">${esc(m?.a||'')}</b><span id="pb">${esc(m?.b||'')}</span>`}</div>`,lab:g.lab?.()||''}}
function tick(dt){if(!g||paused)return;T_+=dt;if(msg&&(msg.t-=dt)<0){msg=null;$('#pn')?.classList.remove('on')}g.step(dt);bitsStep(dt*(g.slow??1))}
function paint(){if(!g||!gl)return;const v0=gl.getParameter(gl.VERTEX_ARRAY_BINDING),p0=gl.getParameter(gl.CURRENT_PROGRAM);ready();n=tn=0;cam.f=H*.9;cam.bg=hex(COL.bg);g.draw();gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(v0);gl.useProgram(p0);gl.bindBuffer(gl.ARRAY_BUFFER,null)}
const sheet_=c=>{cam.bg=c;gl.clearColor(...c,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)};
const halt=on=>{if(!g||paused===on||end_)return;paused=on;if(on){note('Paused','Click to go on',1e9);ac?.suspend?.()}else{msg=null;$('#pn')?.classList.remove('on');ac?.resume?.()}active=Date.now();wake()};
addEventListener('blur',()=>{if(g&&!g.idle)halt(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&g)halt(true)});

/* ---------- keys, mouse, hands, words ---------- */
let down_={};
function key(e,on){if(place!=='play')return false;const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(id==='poker')return on?HOLDEM.key(e,k):false;
 if(!g){if(!on||typing())return false;if(k==='ArrowLeft'||k==='ArrowRight'){pick=ORDER[(ORDER.indexOf(pick)+(k==='ArrowRight'?1:ORDER.length-1))%ORDER.length];panel();return true}if((k==='Enter'||k===' ')&&document.activeElement.tagName!=='BUTTON'){play(pick);return true}return false}
 if(on&&k==='Escape'){back();return true}if(k==='Tab')return false;if(paused){if(on)halt(false);return true}if(end_){if(on&&(k===' '||k==='Enter')&&!e.repeat&&document.activeElement.tagName!=='BUTTON')again();return k!=='Enter'&&k!==' '||document.activeElement.tagName!=='BUTTON'}
 if(on&&e.repeat)return true;down_[k]=on;g.key?.(k,on);return true}
const held=(...k)=>k.some(q=>down_[q]);
document.getElementById('desk').addEventListener('pointerdown',e=>{if(!e.target.matches('.arena')||!g)return;e.preventDefault();document.activeElement?.blur?.();if(paused)return halt(false);if(end_)return;sound();g.down?.(e.clientX,e.clientY,e.button===2||e.ctrlKey?1:0)});
addEventListener('pointerup',e=>{if(place==='play'&&g&&!paused&&!end_)g.up?.(e.clientX,e.clientY,e.button===2?1:0)});addEventListener('pointermove',e=>{if(place==='play'&&g&&!paused)g.move?.(e.clientX,e.clientY)});
addEventListener('contextmenu',e=>{if(e.target.closest?.('.arena'))e.preventDefault()});addEventListener('blur',()=>{down_={}});
addEventListener('keyup',e=>{if(place==='play'&&g&&!typing())key(e,false)});
// true means the game used the hands, so they do not press buttons as well
const hands=L=>{if(!g||paused||end_||!g.hands)return false;g.hands(L);wake();return true};
function act_(a,x){if(id==='poker'&&HOLDEM.act(a,x))return true;if(!a.startsWith('p_'))return false;if(a==='p_pick'){pick=x;panel()}else if(a==='p_go')play(x);else if(a==='p_again')again();else if(a==='p_back')back();else if(a==='p_mute'){mine().mute=!mine().mute;saveState();if(ac)out.gain.value=quiet()?0:.8;panel(true)}else if(a==='p_hands'){say(useHands(!hOn),false);panel(true)}else if(!HOLDEM.act(a,x))g?.act?.(a,x);return true}
const NAMED=[[/(?:sand ?)?worm(?: rider)?|shai.?hulud|dune/,'worm'],[/web ?swing(?:ing)?|swing(?:ing)?|spider.?man/,'swing'],[/(?:desk )?drums?|drum ?kit|(?:a )?beat|drumming/,'drums'],[/buzzer(?: ?beater)?|(?:the )?last shot|(?:some )?hoops/,'buzzer'],[/(?:texas )?hold.?em|poker|cards/,'poker']];
const which=x=>NAMED.find(([r])=>new RegExp(`^(?:a |an |the |some )?(?:giant |big |huge )?(?:${r.source})(?: game| table)?$`).test(x))?.[1];
function order(q){let m;
 if(m=/^(?:turn (?:yourself )?into|become|shape ?shift (?:in)?to|change (?:yourself )?into|transform into|morph into|be) (.+)$/.exec(q)){const k=which(m[1]);if(k==='worm')return()=>{play('worm');return''}}
 if(m=/^(?:play|start|open|launch|let me play|let's play|go to|show me|give me|i want to play|i want to|ride|shoot|do|sit down (?:at|for)|deal me into)(?: me)? (.+)$/.exec(q)){const k=which(m[1]);if(k)return()=>play(k)}
 if(/^(?:deal me in|deal)$/.test(q)&&place!=='build')return()=>play('poker');if(place!=='play'&&!/^(?:desk drums|web swing|worm rider|buzzer beater|poker|(?:texas )?hold.?em)$/.test(q))return null;const k=which(q);if(k)return()=>play(k);
 if(id&&/^(?:leave|stop playing|quit|exit|all games|leave the (?:game|table)|get me out|stop the game|(?:other|another) game)$/.test(q))return()=>{back();return''};
 if(id&&id!=='poker'&&/^(?:again|restart|one more(?: time)?|play again|try again|start over|run it back)$/.test(q))return()=>{again();return''};
 if(id&&/^pause$/.test(q))return()=>{halt(true);return''};if(paused&&/^(?:go on|resume|continue|unpause|keep going)$/.test(q))return()=>{halt(false);return''};
 if(/^(?:sound|music) (on|off)$|^mute(?: the)?(?: sound| game)?$/.test(q))return()=>{const on=/on$/.test(q);if(!!mine().mute===on)act_('p_mute');return on?'Sound on':'Sound off'};
 return id==='poker'?HOLDEM.order(q):g?.order?.(q)||null}
const MADE={};
return{MADE,V,TAU,lim,mix,ease,near,seeded,FIB,SEED,cam,dot,tri,quad,dune,sand,cloud,place:place_,flush,aim,ray,see,tube,orb,man,bend,bit,burst,bits:bitsDraw,sheet:sheet_,sound,tone,rush,hum:hum_,sfx,env,ac:()=>ac,now:()=>ac?.currentTime||0,note,over,set,record,best,mine,held,panel:()=>panel(true),
 play,leave,view,tick,paint,key,hands,act:act_,order,halt,again,back,ended:()=>!!end_,id:()=>id,game:()=>g,paused:()=>paused,moving:()=>!!g&&!paused&&!(end_&&g.done?.()),dark:()=>!!g,unload(){G=null;clouds=new Map()},
 BODY:()=>figure(pick).filter((_,i,a)=>a.length<900||i%Math.ceil(a.length/850)===0),home:()=>GAMES[pick].name,tap:(e,v)=>g?.tap?.(e,v)}
})();
