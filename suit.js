/* The suit: the agent leaves its place, comes to your wrist and changes shape there. A bracelet, a sword, a rope, or any thing you name.
   In 3D your forearm is drawn in dots, and parts you made can be worn on it and used. The galaxy behind 3D is here too.
   Everything is small cubes, placed in points on the screen, x right, y down, z towards you. */
const SUIT=(()=>{
const M=1500,CAP=11000,D=new Float32Array(CAP*8),TAU=Math.PI*2,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*k*(k*(k*6-15)+10);
let n=0,now=0,prog=null,back=null;
const cube=(x,y,z,s,v,a=0,b=0,g=0)=>{if(n>=CAP||s<.2)return;const j=n++*8;D[j]=x;D[j+1]=y;D[j+2]=z;D[j+3]=s;D[j+4]=v;D[j+5]=a;D[j+6]=b;D[j+7]=g};
const board=()=>place==='build'&&!st?.pad;

/* ---------- the agent's cubes ---------- */
const P=new Float32Array(M*4),S0=new Float32Array(M*4),VV=new Float32Array(M),SEED=Float32Array.from({length:M},(_,i)=>(i*.754877)%1),Q=new Float32Array(5);
let form='',at=-9,away=0,ang=0,fig=null,figs=0;
// they leave in a stream, one after the other, winding around the way they go, and tumble until they are in place
const LEN=.6,LATE=.5,busy_=()=>form&&now-at<LEN+LATE+.05;
function become(k){if(k===form)return;if(!form){for(let i=0;i<M;i++){ball(i);P.set(Q.subarray(0,4),i*4)}}S0.set(P);form=k;at=now}
const FIB=Array.from({length:520},(_,i)=>{const y=1-2*(i+.5)/520,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)]});
function ball(i){const q=FIB[i%520],k=i%6?1:.42,R=A.R,w=turn3([q[0]*R*k,q[1]*R*k,q[2]*R*k],spin+yaw,pitch);Q[0]=A.x+w[0];Q[1]=A.y+w[1];Q[2]=w[2];Q[3]=i<520?Math.max(1.5,R/70):0;Q[4]=.6+.4*lim(w[2]/R*.5+.5,0,1)}
function bracelet(i,a){const N_=450;if(i>=N_){const j=i%N_;bracelet(j,a);Q[3]=0;return}const b=i%3,j=(i/3|0)/150*TAU+ang*(b===1?-1.25:1),u=a.u,l=a.l,r=l*(b===1?.5:.45),up=(i/3|0)%10<3?1.09:1,c=Math.cos(j)*r*up,e=Math.sin(j)*r*up,k=l*(.2+(b-1)*.14);
 Q[0]=a.w[0]+u[0]*k-u[1]*c;Q[1]=a.w[1]+u[1]*k+u[0]*c;Q[2]=900+e;Q[3]=l*(up>1?.062:.042);Q[4]=lim(.55+e/r*.5,.12,1)}
// the sword, measured in palm lengths: t along it, s across it. plates with gaps between them, a hot line down the middle, a bright edge
const LONG=5.5,HALF=.19,back_=f=>f<.82?HALF:HALF*(1-2*Math.pow((f-.82)/.18,1.15));
function sword(i){const b=blade,U=b.l;let t,s,z=0,c,v,wave=Math.exp(-(((now*.9)%1.5-.2-(i<1000?(i/5|0)/199:i<1150?(i-1000)/149:(i-1150)/89))**2)*160);
 if(i<1000){const k=i%5,f=(i/5|0)/199,hi=back_(f),w=hi+HALF,ph=(f*8+Math.abs(k-2)*.11)%1;t=.45+f*LONG;s=-HALF+(k+.5)/5*w;z=(2-Math.abs(k-2))*.035;c=Math.max(w/5,LONG/199)*1.06;v=-(.2+.14*((f*8+Math.abs(k-2)*.11|0)%2)+(k===0?.3:k===4?.16:0)+.6*wave);if(ph<.09){c*=.6;z-=.03;v=-.03}if(k===4&&(f>.2&&f<.25||f>.285&&f<.31))c=0;if(k===2)v=-.05-.5*wave}
 else if(i<1150){const f=(i-1000)/149;t=.45+f*(LONG+.03);s=-HALF-.03;z=.06;c=.045+.02*wave;v=1.3}
 else if(i<1240){const f=(i-1150)/89;t=.55+f*LONG*.76;s=0;z=.17;c=.042+.045*wave;v=2;if((f*8)%1<.12)c=0}
 else if(i<1380){const g=i-1240,q=g%2?1:-1,m=(g/6|0)/23,row=(g/2|0)%3-1;t=.36+Math.pow(m,1.7)*(q>0?.95:.5)+row*.07*(1-m*.8);s=q*(.1+m*(q>0?.62:.5));z=.05;c=.105*(1-m*.62);v=row<0?1.3:row?-.25:-.6}
 else if(i<1450){const f=(i-1380)/69;t=.3-f*1.2;s=Math.cos(i*.9)*.075;z=Math.sin(i*.9)*.075;c=.08;v=shut?.near&&!shut.grip?1.3:i%7<3?-.55:-.1}
 else if(i<1468){const g=(i-1450)/18*TAU*2,r=i%2?.12:.06;t=-1.02+Math.cos(g)*r*1.3;s=Math.sin(g)*r;c=.07;v=.95}
 else if(i<1500){const g=i-1468,q=g>>3,m=(g%8)/7;t=1.5+q*.92+m*.62;s=HALF+.13+.035*Math.sin(now*2.6+q*1.7)-m*.05;z=.04;c=.075*(1-Math.abs(m-.4)*1.2);v=1.3}
 else{t=.4;s=0;c=0;v=0}
 const S_=s*.96,Z=z+s*.28;Q[0]=b.p[0]+b.d[0]*t*U*b.k-b.d[1]*S_*U;Q[1]=b.p[1]+b.d[1]*t*U*b.k+b.d[0]*S_*U;Q[2]=900+Z*U;Q[3]=c*U;Q[4]=v}
// where the blade is. nobody holding it: it hangs in the air, point up. a hand closed round the hilt: it goes where the hand goes
let blade=null,been=[];
const heart=J=>[(J[5][0]+J[17][0]+J[0][0])/3,(J[5][1]+J[17][1]+J[0][1])/3],hilt=()=>blade?[blade.p[0]-blade.d[0]*.3*blade.l,blade.p[1]-blade.d[1]*.3*blade.l]:shut.p;
const nigh_=J=>{const c=heart(J),h=hilt();return Math.hypot(c[0]-h[0],c[1]-h[1])<1.35*Math.max(shut.l,Math.hypot(J[9][0]-J[0][0],J[9][1]-J[0][1]))};
function wield(dt){const w=shut,q=w.grip!==null&&hands_.find(q=>q.id===w.grip);if(!blade)blade={p:[w.p[0]-.04*w.l,w.p[1]-.3*w.l],d:[-.12,-.993],l:w.l,k:1};let {p,d,l}=blade,to,e;
 if(q){const J=q.J,u=Math.max(34,Math.hypot(J[9][0]-J[0][0],J[9][1]-J[0][1])),x=(J[9][0]-J[0][0]+J[5][0]-J[17][0])/u,y=(J[9][1]-J[0][1]+J[5][1]-J[17][1])/u,m=Math.hypot(x,y)||1,c=heart(J);w.g=still?1:Math.min(1,w.g+dt/.14);l+=(u-l)*(1-Math.exp(-dt*12));to=[x/m,y/m];e=1-Math.exp(-dt*(w.g<1?16:30));d=d.map((v,i)=>v+(to[i]-v)*e);const n_=Math.hypot(...d)||1;d=d.map(v=>v/n_);const h=c.map((v,i)=>v+d[i]*.3*l),k=w.g<1?1-Math.exp(-dt*26):1,o=p;p=p.map((v,i)=>v+(h[i]-v)*k);w.v=p.map((v,i)=>w.v[i]*.6+(v-o[i])/Math.max(dt,.004)*.4)}
 else{w.g=still?0:Math.max(0,w.g-dt/.14);e=1-Math.exp(-dt*5);const a=now*.7;to=[-.12+.03*Math.sin(a),-.99];d=d.map((v,i)=>v+(to[i]-v)*e);if(Math.hypot(...d)<.2)d=[d[0]+.3,d[1]];const n_=Math.hypot(...d)||1;d=d.map(v=>v/n_);w.v=w.v.map(v=>lim(v,-900,900)*Math.exp(-dt*5));p=p.map((v,i)=>v+w.v[i]*dt);p[1]+=Math.cos(now*1.7)*.12;const safe=[lim(p[0],l,W-l),lim(p[1],H*.45,H-l*1.15)];p=p.map((v,i)=>v+(safe[i]-v)*e)}
 blade={p,d,l,k:Math.min(1,H*.68/(l*(LONG+.45)))};if(q&&w.g===1)been.push({...blade,t:now});else been=[];been=been.filter(q=>now-q.t<.17)}
// where a dot of a holding hand goes: f is the finger (0 is the thumb), u runs from the knuckle to the tip, w is across the finger
function clasp(id,f,u,w){if(shut?.grip!==id||!blade||!shut.g)return null;const b=blade,U=b.l,th=-1.75+(f===4?3:3.45)*u,s=f?Math.sin(th)*.27:-.36+.52*u,t=f?.13-.225*(f-1)+w*.7:-.02+.26*u+w,c=f?Math.cos(th):.9;return[b.p[0]+b.d[0]*t*U*b.k-b.d[1]*s*U,b.p[1]+b.d[1]*t*U*b.k+b.d[0]*s*U,c,ease(shut.g)]}
// palm dots the hilt would cover
const covered=(id,x,y)=>{if(shut?.grip!==id||!blade||shut.g<.5)return false;const b=blade,X=x-b.p[0],Y=y-b.p[1];return Math.abs(X*b.d[1]-Y*b.d[0])<b.l*.16};
const on_=(b,f)=>{const r=(.45+f*LONG)*b.l*b.k;return[b.p[0]+b.d[0]*r,b.p[1]+b.d[1]*r]};
// the light a fast swing leaves behind
function trail(){for(let i=1;i<been.length;i++){const a=been[i-1],b=been[i],x=on_(a,1),y=on_(b,1),far=Math.hypot(x[0]-y[0],x[1]-y[1]);if(far<16)continue;const n_=Math.min(7,Math.ceil(far/22));for(let j=0;j<n_;j++){const u=j/n_,old=1-(now-(a.t+(b.t-a.t)*u))/.17;if(old<=0)continue;for(let g=0;g<30;g++){const f=.3+.7*g/29,p=on_(a,f),q=on_(b,f);cube(p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,860,b.l*.075*old*(.35+.65*f),g>27?2:.15+.8*old*f,0,0)}}}}
const swift=new WeakMap();let met=new Map(),sparks=[];
function cutting(dt){if(been.length<2)return;const a=been.at(-2),b=been.at(-1),x=on_(a,1),y=on_(b,1),far=Math.hypot(x[0]-y[0],x[1]-y[1]),n_=Math.max(1,Math.min(9,Math.ceil(far/34)));
 if(board())for(let j=1;j<=n_;j++){const u=j/n_;for(let g=0;g<12;g++){const f=(g+.5)/12,p=on_(a,f),q=on_(b,f),X=p[0]+(q[0]-p[0])*u,Y=p[1]+(q[1]-p[1])*u;if(X<0||Y<0||X>W||Y>H)continue;const k=WS.touch(X,Y).k,o=WS.parts()[k];if(!o||now-(swift.get(o)||-9)<.45)continue;const e=met.get(o)||{n:0,x:0,y:0,v:[0,0],t:now};e.n++;e.x+=X;e.y+=Y;e.v[0]+=(q[0]-p[0])/dt;e.v[1]+=(q[1]-p[1])/dt;e.seen=now;met.set(o,e)}}
 for(const [o,e] of met){if(e.seen===now&&now-e.t<.07)continue;met.delete(o);const c=[e.x/e.n,e.y/e.n],v=[e.v[0]/e.n,e.v[1]/e.n],s=Math.hypot(...v);if(s<420)continue;const u=[v[0]/s,v[1]/s],M_=WS.slice(o,[c[0]-u[0]*90,c[1]-u[1]*90],[c[0]+u[0]*90,c[1]+u[1]*90]);if(M_){for(const q of M_)swift.set(q,now);spark(c,u,130);buzz()}}}
const spark=(c,u,r)=>{for(let i=0;i<46;i++){const f=(rnd()-.5)*2;sparks.push({x:c[0]+u[0]*f*r,y:c[1]+u[1]*f*r,v:[(rnd()-.5)*260+u[0]*340*rnd(),(rnd()-.5)*260+u[1]*340*rnd()],t:now,s:2+rnd()*4.5})}};
function glint(dt){sparks=sparks.filter(q=>now-q.t<.5);for(const q of sparks){q.x+=q.v[0]*dt;q.y+=q.v[1]*dt;q.v[1]+=700*dt;const k=1-(now-q.t)/.5;cube(q.x,q.y,980,q.s*k,k>.55?1:2,q.x*.05,q.y*.05)}}
function along(f,a){const e=rope.e,dx=e[0]-a.w[0],dy=e[1]-a.w[1],l=Math.hypot(dx,dy)||1,age=now-rope.t,amp=(64*Math.exp(-age*3.4)+5)*4*f*(1-f),w=Math.sin(f*15-age*26)*amp,sag=rope.U?26*4*f*(1-f):0;return[a.w[0]+dx*f-dy/l*w,a.w[1]+dy*f+dx/l*w+sag]}
function whip(i,a){if(i>=620){bracelet((i-620)*3%450+1,a);if(i>=770)Q[3]=0;return}if(i>=500){const j=(i-500)/120*TAU*2+now*3,r=rope.U?rope.r:9;Q[0]=rope.e[0]+Math.cos(j)*r;Q[1]=rope.e[1]+Math.sin(j)*r*.42;Q[2]=rope.z+Math.sin(j)*r;Q[3]=rope.U?4.2:3;Q[4]=1;return}
 const f=i/499,[x,y]=along(f,a),g=i*1.9+now*5,q=a.l*.055*(1-f*.35);Q[0]=x+Math.cos(g)*q;Q[1]=y+Math.sin(g)*q;Q[2]=900+(rope.z-900)*f+Math.sin(g)*q;Q[3]=a.l*(i%9?.036:.058)*(1-f*.3);Q[4]=i%9?.62:1}
function thing_(i){const q=fig.pts[i],R=fig.R();if(!q){Q[0]=fig.x();Q[1]=fig.y();Q[3]=0;return}const w=turn3([q[0]*R,q[1]*R,q[2]*R],figs,.3);Q[0]=fig.x()+w[0];Q[1]=fig.y()+w[1];Q[2]=700+w[2];Q[3]=fig.s*R;Q[4]=q[3]===2?2:lim((.35+.65*(w[2]/R*.5+.5))*(q[3]>.9?1:.72),.1,1)}
function swarm(dt){if(shut&&now-shut.seen>8)shut=null;const a=lead(),want=fig?'fig':shut&&place!=='home'?'sword':a&&place!=='home'?rope?'rope':'bracelet':'';
 if(want)become(want);else if(form&&form!=='ball')become('ball');
 if(!form){away=0;return}
 const goal=form==='ball'&&now-at>LEN+LATE?0:1;if(!goal){form='';away=0;return}away=1;
 const talk_=lim(lvl*1.6+(told?.25:0)+(busy?.5:0),0,1);ang+=dt*(1.3+talk_*9);figs+=dt*.7;if(shut&&form==='sword')wield(dt);else{blade=null;been=[];met.clear()}
 if(!a&&!fig&&form!=='ball'&&form!=='sword'||form==='sword'&&!blade)return;
 for(let i=0;i<M;i++){const j=i*4;if(form==='ball')ball(i);else if(form==='fig')thing_(i);else if(form==='sword')sword(i);else if(form==='rope')whip(i,a);else bracelet(i,a);
  const k=still?1:lim((now-at-((i/M)*.8+SEED[i]*.2)*LATE)/LEN,0,1),e=ease(k);let x=Q[0],y=Q[1],z=Q[2],s=Q[3],v=Q[4],r=0,r2=0,r3=0;
  if(k<1){const dx=x-S0[j],dy=y-S0[j+1],d=Math.hypot(dx,dy)||1,h=Math.sin(Math.PI*k),g=i/M*TAU*3+k*7,w=(18+Math.min(90,d*.2))*h*(.55+SEED[i]*.6);x=S0[j]+dx*e-dy/d*Math.cos(g)*w;y=S0[j+1]+dy*e+dx/d*Math.cos(g)*w;z=S0[j+2]+(z-S0[j+2])*e+Math.sin(g)*w*1.4;const s1=Math.max(s,S0[j+3],2.6)*1.35;s=(S0[j+3]+(s-S0[j+3])*e)*(1-h)+(s||S0[j+3]?s1:0)*h;r=(1-e)*(5+SEED[i]*6)*(h>0?1:0);r2=r*.7;v=Math.max(v>1.5&&k<.8?1:v,.35+.6*Math.abs(Math.sin(g)))}
  else if(form==='bracelet'){r=ang;r2=.4}
  if(form==='sword'){r+=-.5*e;r2+=-.22*e;r3=Math.atan2(blade.d[1],blade.d[0])*e}
  P[j]=x;P[j+1]=y;P[j+2]=z;P[j+3]=s;cube(x,y,z,s,v,r,r2,r3)}
 if(form==='sword'&&now-at>.5&&shut?.g===1&&shut.grip!==null){trail();cutting(dt)}}

/* ---------- your arm ---------- */
let shut=null,rope=null,pts_=null,hold=null,lastArm=0,held=false;
const side=()=>st?.arm||0,wornL=()=>st?.worn||[];
// the hand that wears things: the one you used before if it can be seen, otherwise the one that can
function lead(){if(!hOn||!hands_.length)return null;const L=hands_.filter(q=>q.a>.25);if(!L.length)return null;const h=H2.find(h=>side()&&h.side===side()&&L.some(q=>q.id===h.id))||H2.find(h=>L.some(q=>q.id===h.id)),q=L.find(q=>q.id===h?.id)||L[0];return limb(q,h)}
function limb(q,h){const J=q.J,w=J[0],m=J[9],l=Math.hypot(m[0]-w[0],m[1]-w[1])||1,v=h?.av||q.av||[-(m[0]-w[0])/l*2.5,-(m[1]-w[1])/l*2.5],d=Math.hypot(...v)||1;q.av=v;return{h,q,w,l:Math.max(34,l),L:Math.max(34,l)*lim(d,1.6,2.9),u:[v[0]/d,v[1]/d],p:[w[0]+(m[0]-w[0])*.85,w[1]+(m[1]-w[1])*.85],a:q.a,roll:q.roll||0,q}}
const DOT=(()=>{const o=[];for(let i=0;i<30;i++)for(let j=0;j<20;j++)o.push([(i+.5)/30,(j+(i%2)*.5)/20*TAU,.4+SEED[(i*20+j)%M]*.25,1]);for(let k=0;k<5;k++)for(let i=0;i<64;i++)o.push([(i+.5)/64,k/5*TAU+.3,.95,1.25]);return o})();
const girth=f=>.33+.22*Math.sin(Math.min(1,f*1.15)*Math.PI*.62);
function arm(a){const {w,u,l,L}=a,N_=[-u[1],u[0]];for(const [f,g,v,s] of DOT){if(f<.16&&form==='bracelet')continue;const e=g+a.roll,r=l*girth(f),c=Math.cos(e)*r,z=Math.sin(e)*r,d=f*L;cube(w[0]+u[0]*d+N_[0]*c,w[1]+u[1]*d+N_[1]*c,500+z,2*s*a.a,v*.7*(.4+.6*(z/r*.5+.5)))}
 for(let i=0;i<2;i++)for(let k=0;k<40;k++){const e=k/40*TAU,f=i?.98:.2,r=l*girth(f)*1.08;cube(w[0]+u[0]*f*L+N_[0]*Math.cos(e)*r,w[1]+u[1]*f*L+N_[1]*Math.cos(e)*r,500+Math.sin(e)*r,2.6*a.a,.9)}}
// what you wear
const clouds=new WeakMap();let cool=[],kickAt=[];
const cloud=p=>{const ready=p.L.every(q=>q.k!=='Mesh'||SOLID.get(q.src));let c=clouds.get(p);if(c&&c.ready===ready)return c;for(const q of p.L)if(q.k==='Mesh'&&!SOLID.get(q.src))SOLID.load(q.src).then(()=>wake());const pts=WS.dust(p.L,760),E=[0,1,2].map(i=>Math.max(...pts.map(q=>Math.abs(q[i])))),o=[0,1,2].sort((a,b)=>E[b]-E[a]);
 // a fan faces forward, everything else lies along the arm
 const ax=p.does==='fan'?[o[2],o[0],o[1]]:[o[0],o[2],o[1]];clouds.set(p,c={ready,pts,ax,h:E[ax[1]]});return c};
const seat=(a,p,i)=>{const N_=[-a.u[1],a.u[0]],g=Math.PI/2+(a.roll-(p.roll||0)),f=p.t,s=a.l*.92,c=cloud(p),r=a.l*girth(f)+(p.does==='fan'?s*.72:c.h*s),out=[N_[0]*Math.cos(g),N_[1]*Math.cos(g),Math.sin(g)],side_=[N_[0]*-Math.sin(g),N_[1]*-Math.sin(g),Math.cos(g)],b=[a.w[0]+a.u[0]*f*a.L+out[0]*r,a.w[1]+a.u[1]*f*a.L+out[1]*r,620+out[2]*r];return{b,out,side_,s,c}};
function worn(a,dt){wornL().forEach((p,i)=>{const {b,out,side_,s,c}=seat(a,p,i),k=kickAt[i]||{},age=now-(k.t??-9);p.spin_??=0;if(p.does==='fan')k.w=(k.w||0)+((aim_?16:.8)-(k.w||0))*Math.min(1,dt*3);kickAt[i]=k;k.g=(k.g||0)+(k.w||0)*dt;let o=[0,0,0],far=0;
  if(p.does==='spring'&&age<.7&&k.to){far=age<.13?age/.13:age<.2?1:1-ease((age-.2)/.5);o=[(k.to[0]-b[0])*far,(k.to[1]-b[1])*far,(0-b[2])*far*.8];for(let j=0;j<90;j++){const f=j/90,g=f*TAU*9,q=a.l*.13;cube(b[0]+o[0]*f+Math.cos(g)*q,b[1]+o[1]*f+Math.sin(g)*q,b[2]+o[2]*f,2.6*a.a,.8)}}
  else if(age<.25){const q=Math.exp(-age*16)*a.l*.2;o=[a.u[0]*q,a.u[1]*q,0]}
  const z=s*(1-far*.25);for(const q of c.pts){let X=q[c.ax[0]],Y=q[c.ax[1]],Z_=q[c.ax[2]];if(p.does==='fan'){const e=Math.cos(k.g),f=Math.sin(k.g);[Y,Z_]=[Y*e-Z_*f,Y*f+Z_*e]}cube(b[0]+o[0]-a.u[0]*X*z+out[0]*Y*z+side_[0]*Z_*z,b[1]+o[1]-a.u[1]*X*z+out[1]*Y*z+side_[1]*Z_*z,b[2]+o[2]+out[2]*Y*z+side_[2]*Z_*z,a.l*.046*a.a,q[3]===2?2:lim(.72+.3*(out[2]*Y+side_[2]*Z_),.45,1))}})}
const DOES={shoot:'It shoots',spring:'It punches',fan:'It blows'},guess=L=>{const k=L.length===1?WS.nameOf(L[0]):'';return/Wheel|Gear|Star|Ring/.test(k)?'fan':/Tube|Pipe|Cone|Pole|Cup/.test(k)||L.length>1?'shoot':'spring'};
function wear(U,f){if(!st)return'';const L=JSON.parse(JSON.stringify(U)).map(p=>{for(const k of['g','lock','hid','cut'])delete p[k];return p}),w=st.worn??=[];if(w.length>=4)return'Your arm is full. Say take it off first';const a=lead(),free=[.36,.62,.84,.2].find(q=>w.every(p=>Math.abs(p.t-q)>.12))??.5,does=guess(L);w.push({L,does,t:+(f??free).toFixed(2),roll:a?.roll||0});lastArm=w.length-1;saveState();wake();return`On your arm. ${DOES[does]}. Point to use it`}
// a part let go over your other arm stays on it
function dock(h){const g=WS.grip(),o=H2.find(q=>q!==h&&q.id!==h.id&&!q.miss);if(!board()||!g?.set||!g.kept||!o)return false;const q=hands_.find(q=>q.id===o.id);if(!q)return false;const a=limb(q,o),x=h.x-a.w[0],y=h.y-a.w[1],f=(x*a.u[0]+y*a.u[1])/a.L,d=Math.abs(-x*a.u[1]+y*a.u[0]);if(f<-.1||f>1.1||d>a.l*.85)return false;const U=WS.revert();if(!U)return false;if(o.side)st.arm=o.side;say(wear(U,lim(f,.26,.88)),false);panel(true);return true}

/* ---------- using it: point, and everything you wear works at once ---------- */
let aim_=null,test_=null;
function use(dt){aim_=null;if(!board()||WS.froze())return;const a=lead();if(pts_&&now-pts_.t<.25)aim_=pts_;if(test_){if(now>test_.end)test_=null;else aim_=test_}if(!aim_)return;active=Date.now();const {x,y}=aim_,L=wornL().length?wornL():test_?[{does:'shoot',t:.4,L:[]}]:[];
 for(let j=0;j<14;j++){const g=j/14*TAU+now*1.5;cube(x+Math.cos(g)*13,y+Math.sin(g)*13,1000,2.6,2)}cube(x,y,1000,3,2);
 L.forEach((p,i)=>{const b=a&&p.L.length?seat(a,p,i).b:[W*.5+i*50,H*.9,560];if(p.does==='fan'){WS.blow(x,y,dt);for(let j=0;j<46;j++){const f=(j/46+now*2.2+SEED[j])%1,g=SEED[j+60]*TAU,r=(10+f*60)*SEED[j+140];cube(b[0]+(x-b[0])*f+Math.cos(g)*r,b[1]+(y-b[1])*f+Math.sin(g)*r,b[2]*(1-f),2.2,.75)}return}
  if(now<(cool[i]||0))return;kickAt[i]={...kickAt[i],t:now,to:[x,y]};if(p.does==='spring'){cool[i]=now+1;setTimeout(()=>{if(board()&&!WS.froze())WS.punch(x,y,1700)},120)}else{cool[i]=now+.24;WS.fire([b[0]-a?.u[0]*a?.l*.7||b[0],b[1]-a?.u[1]*a?.l*.7||b[1],b[2]],x,y)}})}
// balls in the air
function shots(){for(const q of WS.flying()){const p=WS.see(q.o),f=1100/(1100-Math.min(p[2],760))*WS.Z();for(let i=0;i<34;i++){const e=FIB[i*15];cube(p[0]+e[0]*q.s*f,p[1]+e[1]*q.s*f,p[2]+e[2]*q.s*f,2.6*f,lim(.6+e[2]*.4,.2,1))}}}

/* ---------- things thrown at you ---------- */
let inc=null,thud=0;const nigh=(a,x,y)=>{const p=on_(a,0),q=on_(a,1),dx=q[0]-p[0],dy=q[1]-p[1],f=lim(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-p[0]-dx*f,y-p[1]-dy*f)};
const throwing=()=>!!inc;
function throw_(on=!inc){if(on&&place!=='build')return'Open Build first';inc=on?{next:now+.8,L:[],n:0,ok:0}:null;wake();if(place==='build')setTimeout(()=>panel(true));return on?'Make a fist, then snap it open. Grab the sword by the hilt':'Stopped'}
function incoming(dt){if(!inc)return;if(!board()){inc=null;return}if(WS.froze())dt=0;else if(now>inc.next&&inc.n<24){inc.n++;inc.next=now+lim(1.25-inc.n*.025,.6,2);const x=(rnd()-.5)*W*.42,y=(rnd()-.45)*H*.4;inc.L.push({p:[(rnd()-.5)*W*2.2,-H*.4+(rnd()-.5)*H*.6,-3400],g:[x,y,760],t:0,d:1.35,r:20+rnd()*14,a:rnd()*9})}
 const a=form==='sword'&&blade&&shut?.g===1&&now-at>.5?blade:null;inc.L=inc.L.filter(q=>{if(q.v){q.v[1]+=1500*dt;for(let i=0;i<3;i++)q.p[i]+=q.v[i]*dt;q.t+=dt}else{q.t+=dt;const k=q.t/q.d;q.c=[0,1,2].map(i=>q.p[i]+(q.g[i]-q.p[i])*k);q.c[1]-=Math.sin(Math.PI*Math.min(1,k))*160}const c=q.v?q.p:q.c,f=1100/(1100-Math.min(c[2],860)),x=W/2+c[0]*f,y=H*.5+c[1]*f;
  if(!q.v&&c[2]>60){if(a&&nigh(a,x,y)<q.r*f*1.05+a.l*.25){q.p=[...c];q.t0=q.t;q.cut=[-a.d[1],a.d[0]];q.v=[(rnd()-.5)*260,-300-rnd()*160,-260];spark([x,y],a.d,q.r*f*1.6);inc.ok++;buzz()}else if(c[2]>700){thud=now;return false}}
  if(q.v&&(q.t>4||c[2]<-4200))return false;const s=q.r*f;for(let i=0;i<64;i++){const X=(i%4)/3-.5,Y=(i/4%4|0)/3-.5,Z_=(i/16|0)/3-.5;if(Math.max(Math.abs(X),Math.abs(Y),Math.abs(Z_))<.4)continue;const w=turn3([X*s*1.8,Y*s*1.8,Z_*s*1.8],q.a+q.t*3,q.t*2);if(q.cut){const g=w[0]*q.cut[0]+w[1]*q.cut[1]>0?1:-1,k=(q.t-q.t0)*230*f+3;w[0]+=q.cut[0]*g*k;w[1]+=q.cut[1]*g*k}cube(x+w[0],y+w[1],Math.min(980,c[2]+w[2]),s*.5,lim(.45+w[2]/s*.4,.15,1),q.a+q.t*3,q.t*2)}return true});
 if(inc.n>=24&&!inc.L.length){const k=inc.ok;inc=null;setTimeout(()=>panel(true));say(`Cut ${k} of 24`,false)}}

/* ---------- reading your hands. called for every look the camera takes ---------- */
const out=(j,t,p)=>{const d=k=>Math.hypot((j[k*2]-j[0])*4/3,j[k*2+1]-j[1]);return j[t*2]>=0&&j[p*2]>=0&&d(t)>d(p)*1.2};
let palm_=null;
const call=h=>{const q=hands_.find(q=>q.id===h.id);if(!q)return;const J=q.J;shut={p:heart(J),l:Math.max(34,Math.hypot(J[9][0]-J[0][0],J[9][1]-J[0][1])),grip:null,g:0,v:[0,0],open:0,shutting:0,near:false,seen:now}};
function read(L){const T_=performance.now()/1000;if(shut){shut.near=false;if(shut.grip!==null&&!L.some(h=>h.id===shut.grip&&!h.miss)&&now-shut.seen>.6)shut.grip=null}if(rope&&!L.some(h=>h.id===rope.id&&!h.miss)&&T_-rope.seen>.5)loose();
 for(const h of L){if(h.miss||h.j?.length!==42)continue;h.id??=Math.random();const j=h.j,l=Math.hypot((j[18]-j[0])*4/3,j[19]-j[1])||.01,s=palm(j)||l,q=hands_.find(q=>q.id===h.id);
  // the forearm, in lengths of the palm. when the elbow is out of the picture it goes on straight behind the hand
  let v=h.e?[(h.e[0]-j[0])*4/3/l,(h.e[1]-j[1])/l]:[-(j[18]-j[0])*4/3/l*2.5,-(j[19]-j[1])/l*2.5];h.av=h.av?h.av.map((o,i)=>o+(v[i]-o)*(h.e?.3:.16)):v;
  if(q){const d=lim((((j[10]-j[0])*4/3)*(j[35]-j[1])-(j[11]-j[1])*((j[34]-j[0])*4/3))/(l*l*.62),-1,1),r=Math.acos(d);q.roll=q.roll===undefined?r:q.roll+(r-q.roll)*.3}
  const g=h.g??={fist:0,fistAt:-9,log:[],flick:-9};if(h.f===0){if(++g.fist>=4)g.fistAt=T_}else g.fist=0;if(WS.grip()?.kept)g.fistAt=-9;
  // a fist snapped open calls the sword. it hangs there until a hand closes round the hilt, and an open hand lets go of it
  if(!shut&&h.f>=4&&T_-g.fistAt<.38&&!h.on&&place!=='home'){g.fistAt=-9;if(rope)loose();call(h)}
  if(shut){const q=hands_.find(q=>q.id===h.id),by=q&&!h.miss&&nigh_(q.J);if(shut.grip===h.id){if(!h.miss)shut.seen=now;if(h.f>=3&&!h.miss){if(++shut.open>=4)shut.grip=null}else shut.open=0}else if(by&&shut.grip===null){shut.near=true;shut.seen=now;if(h.f<=1){if(++shut.shutting>=2){shut.grip=h.id;shut.open=shut.shutting=0;buzz()}}else shut.shutting=0}}
  // the hand itself turning fast on the wrist is a flick. curling the fingers does not count
  const k=[(j[18]-j[0])*4/3/s,(j[19]-j[1])/s];g.log.push([T_,...k,j[0],j[1]]);while(g.log.length&&T_-g.log[0][0]>.17)g.log.shift();const o=g.log[0];
  if(rope?.id===h.id){rope.seen=T_;if(!rope.U&&now-rope.t<.2)aim(h,k)}if(board()&&!h.on&&!shut&&T_-g.flick>.75&&g.log.length>2){const x=k[0]-o[1],y=k[1]-o[2],m=Math.hypot(x,y);if(m>.62){g.flick=T_;rope?loose():cast(h,k)}}
  // pointing: only the first finger is out, and the thumb is not touching it
  if(board()&&!h.on&&shut?.grip!==h.id&&h.r>.4&&out(j,8,6)&&!out(j,12,10)&&!out(j,16,14)&&!out(j,20,18)&&q&&wornL().length){const J=q.J,x=J[8][0]+(J[8][0]-J[6][0])*1.6,y=J[8][1]+(J[8][1]-J[6][1])*1.6;pts_={x:lim(x,0,W),y:lim(y,0,H),t:now}}}
 // one open palm held still stops everything that moves
 const open=L.filter(h=>h.f>=4&&!h.miss&&!h.on&&shut?.grip!==h.id),h=open.length===1&&board()?open[0]:null,moves=WS.loose()||inc?.L.length;
 if(h&&(moves||WS.froze())){if(!palm_||palm_.id!==h.id||Math.hypot(h.x-palm_.x,h.y-palm_.y)>(palm_.on?90:34))palm_=palm_?.on&&palm_.id===h.id?palm_:{id:h.id,x:h.x,y:h.y,t:T_};palm_.seen=T_;if(!palm_.on&&T_-palm_.t>.55){palm_.on=true;held=true;WS.hush(true);say('Frozen. Drop your hand to let it go',false)}}
 else if(palm_&&T_-palm_.seen>.25){palm_=null;if(held){held=false;WS.hush(false)}}
 if(rope)haul(L)}
// the rope flies the way the hand flicked and takes the first part near that line
function cast(h,k){if(!hands_.some(q=>q.id===h.id)||WS.froze())return;rope={id:h.id,t:now,seen:performance.now()/1000,z:900,r:30};aim(h,k);buzz();wake()}
// the flick is still going when it is noticed, so the aim follows the hand for a moment longer
function aim(h,k){const q=hands_.find(q=>q.id===h.id);if(!q)return;const w=q.J[0],l=Math.hypot(...k)||1,u=[k[0]/l,k[1]/l];rope.e??=[...w];rope.want=WS.lasso(q.J[9][0],q.J[9][1],u);rope.far=[w[0]+u[0]*420,w[1]+u[1]*420]}
function loose(){if(!rope)return;if(rope.U)WS.untie(rope.U);rope=null}
function haul(L){const h=L.find(h=>h.id===rope?.id),q=hands_.find(q=>q.id===rope?.id);if(!h||!q||!rope.U)return;const w=q.J[9];rope.goal=[lim(rope.b0[0]+(w[0]-rope.h0[0])*1.5,W*.08,W*.92),lim(rope.b0[1]+(w[1]-rope.h0[1])*1.5,H*.14,H*.92)]}
function ropeStep(){if(!rope)return;const a=lead();if(!a||!board())return loose();const age=now-rope.t;if(!rope.U){let g=rope.far;if(rope.want){const U=rope.want;if(!U.every(p=>WS.parts().includes(p)))rope.want=null;else{const [A_,B_]=WS.ext(U),c=WS.see(A_.map((v,i)=>(v+B_[i])/2));g=c;rope.z=900+(c[2]+30-900)*Math.min(1,age/.34);rope.r=Math.max(14,Math.min(120,(B_[0]-A_[0])*.6*WS.Z()))}}
  const k=Math.min(1,age/.34);rope.e=[a.w[0]+(g[0]-a.w[0])*k,a.w[1]+(g[1]-a.w[1])*k];if(k>=1){if(rope.want){rope.U=rope.want;const p=WS.pull(rope.U,g[0],g[1]);if(!p)return loose();rope.b0=[g[0],g[1]];rope.h0=[...a.q.J[9]];rope.goal=[...rope.b0];buzz()}else if(age>.6)loose()}return}
 if(!rope.U.every(p=>WS.parts().includes(p)))return loose();if(WS.froze())return;const p=WS.pull(rope.U,...rope.goal);if(!p)return loose();rope.e=[p[0],p[1]];rope.z=p[2]+30}

/* ---------- any shape you name ---------- */
const NAMES=['rocket','robot','car','heart','castle','star','truck','tree','house','gear','trophy','pyramid'];let last_=-1;
function turnInto(x,secs=6){const pts=WS.figure(x,900);if(!pts)return null;if(fig)form='was';fig={pts:pts.slice(0,M),s:.055,x:()=>place==='home'?A.x:W/2,y:()=>place==='home'?A.y:H*.42,R:()=>place==='home'?A.R*(agent?.5:1.15):Math.min(W,H)*.22,end:now+secs+1.1,x_:x};figs=-.5;become('fig');wake();return x}

/* ---------- every frame ---------- */
function tick(dt){now+=dt;if(fig&&now>fig.end)fig=null;n=0;if(board()){use(dt);shots()}ropeStep();incoming(dt);swarm(dt);glint(dt);const a=board()&&lead();if(a){arm(a);worn(a,dt)}
 const s=now-thud<.22&&!still?Math.sin(now*90)*(1-(now-thud)/.22)*9:0;if(s||tick.s){cv.style.transform=s?`translate(${s}px,${s*.6}px)`:'';tick.s=s}}
const moving=()=>!!(form||sparks.length||fig||inc||rope||aim_||test_||n&&busy_());
const compile=(vs,fs)=>{const sh=(k,x)=>{const s=gl.createShader(k);gl.shaderSource(s,'#version 300 es\nprecision highp float;'+x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s},p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);return p},spot=(p,o)=>new Proxy({},{get:(_,k)=>o[k]??=gl.getUniformLocation(p,k)});
function paint(){if(!n)return;const v0=gl.getParameter(gl.VERTEX_ARRAY_BINDING),p0=gl.getParameter(gl.CURRENT_PROGRAM);
 if(!prog){const p=compile(`in vec3 c,nn;in vec4 a,b;uniform vec2 res;uniform vec3 low,acc,acct,hot;out vec3 col;
vec3 turn(vec3 q,vec2 a){float k=cos(a.x),e=sin(a.x);q=vec3(q.x*k+q.z*e,q.y,q.z*k-q.x*e);k=cos(a.y);e=sin(a.y);return vec3(q.x,q.y*k-q.z*e,q.z*k+q.y*e);}
vec3 roll(vec3 q,float a){float k=cos(a),e=sin(a);return vec3(q.x*k-q.y*e,q.x*e+q.y*k,q.z);}
void main(){vec2 r=b.yz+vec2(.5,.35);vec3 p=a.xyz+roll(turn(c,r),b.w)*a.w,m=roll(turn(nn,r),b.w);float l=.4+.75*max(dot(m,normalize(vec3(-.4,-.6,.75))),0.),v=b.x;col=v<0.?mix(vec3(.035),acc,-v)*l*1.15:v>1.5?hot*1.12:v>1.05?acct*1.05:(v<.6?mix(low,acc,.22+v/.6*.78):mix(acc,acct,(v-.6)/.4))*l;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,-p.z/3000.,1.);}`,'in vec3 col;out vec4 o;void main(){o=vec4(col,1.);}');
  prog={p,u:spot(p,{}),v:gl.createVertexArray(),b:gl.createBuffer()};gl.bindVertexArray(prog.v);const C=[];for(let a=0;a<3;a++)for(const s of[1,-1]){const f=(u,w)=>{const q=[0,0,0],k=[0,0,0];q[a]=s*.5;q[(a+1)%3]=u*.5;q[(a+2)%3]=w*.5;k[a]=s;return[...q,...k]};C.push(...f(-1,-1),...f(1,-1),...f(1,1),...f(-1,-1),...f(1,1),...f(-1,1))}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(C),gl.STATIC_DRAW);for(const [k,o] of [['c',0],['nn',12]]){const l=gl.getAttribLocation(p,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,o)}
  gl.bindBuffer(gl.ARRAY_BUFFER,prog.b);gl.bufferData(gl.ARRAY_BUFFER,D.byteLength,gl.DYNAMIC_DRAW);for(const [k,o] of [['a',0],['b',16]]){const l=gl.getAttribLocation(p,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,o);gl.vertexAttribDivisor(l,1)}}
 gl.useProgram(prog.p);gl.bindVertexArray(prog.v);gl.bindBuffer(gl.ARRAY_BUFFER,prog.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,n*8));gl.uniform2f(prog.u.res,W,H);for(const k of['low','acc','acct','hot'])gl.uniform3fv(prog.u[k],COL[k]);gl.drawArraysInstanced(gl.TRIANGLES,0,36,n);gl.bindVertexArray(v0);gl.useProgram(p0)}

/* ---------- the open galaxy, all the way around ----------
   the band of the galaxy runs right round you, brightest at its core, with dark dust along the middle */
const VIEW=[-.62,-.42],CORE=[.62,-.36];// where the core sits in the first view: right of and above the middle
function heavens(){let k=11;const R=()=>(k=k*16807%2147483647)/2147483647,G=()=>(R()+R()+R()+R()-2)/1.2,o=[],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},put=(d,s,v,w=0)=>o.push(d[0],d[1],d[2],s,v,w);
 const X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],from=(x,y)=>{const [cy,cp]=VIEW,v=unit([x,y,-1]),c=Math.cos(cp),e=Math.sin(cp),Y=v[1]*c+v[2]*e,z=v[2]*c-v[1]*e,a=Math.cos(cy),b=Math.sin(cy);return[v[0]*a-z*b,Y,z*a+v[0]*b]};
 const C=from(...CORE),along_=from(CORE[0]-.9,CORE[1]+.62),N_=unit(X(C,along_)),V=X(N_,C),at_=(a,h)=>unit([0,1,2].map(i=>C[i]*Math.cos(a)+V[i]*Math.sin(a)+N_[i]*h));
 const wav=(a,h)=>.5+.5*Math.sin(a*5+Math.sin(h*17+a*3)*1.3)*Math.sin(a*11+h*23+1.7)+.35*Math.sin(a*29+h*41);
 // the band, in clumps
 for(let i=0;i<34000;i++){const a=(R()*2-1)*Math.PI,near=Math.exp(-a*a*1.1),g=G(),h=g*(.12+.13*near),dust=Math.abs(h-.022*Math.sin(a*6)-.014*Math.sin(a*17))<.02+.028*wav(a*1.7,0)*(.5+near),c=wav(a,h);if(R()>.3+.75*c||R()>.42+.58*near||dust&&R()<.86)continue;put(at_(a,h),1.1+R()*.8,lim((.2+.5*near)*(.45+.7*c)*(.55+.6*R())*Math.exp(-g*g*.9),.09,.95))}
 // its core: a swollen, bright middle
 for(let i=0;i<5200;i++){const r=Math.pow(R(),1.7)*.36,g=R()*TAU,a=Math.cos(g)*r*1.35,h=Math.sin(g)*r*.62;if(Math.abs(h-.012*Math.sin(a*14))<.017&&R()<.85)continue;put(at_(a,h),1.2+R()*.9,lim(1-r*2.1+R()*.15,.16,1))}
 // thin clouds of gas, drawn as threads that wander
 for(const [x,y,z] of[[-1.1,-.5,.3],[.1,.95,.34],[2.6,.5,.3],[-3.4,-.7,.36]]){const c=from(x,y),u=unit(X(c,[.3,1,.2])),w=X(c,u);for(let q=0;q<26;q++){let a=G()*z*.5,b=G()*z*.4,g=R()*TAU;for(let i=0;i<80;i++){g+=G()*.5;a+=Math.cos(g)*.007;b+=Math.sin(g)*.007;const f=Math.exp(-(a*a+b*b)/(z*z)*2.4);if(R()<f)put(unit(c.map((v,i)=>v+u[i]*(a+G()*.012)+w[i]*(b+G()*.012))),1.2,.12+.34*f*R())}}}
 // other galaxies, far off, each tilted its own way
 for(const [x,y,z,tilt,turn] of[[-.72,-.62,.15,.42,.5],[1.7,.75,.1,.75,2.1],[-1.9,.5,.12,.3,1.2],[-.35,1.5,.13,.6,.2],[4,-.9,.12,.5,2.7],[-4.5,.4,.15,.35,.9]]){const c=from(x,y),u=unit(X(c,[.2,1,.1])),w=X(c,u);for(let i=0;i<1300;i++){const core=i<330,r=core?Math.abs(G())*.2:.12+Math.pow(R(),.8)*.88,g=core?R()*TAU:(i%2)*Math.PI+r*5.2+G()*(.22+.2*r),a=Math.cos(g)*r*z,b=Math.sin(g)*r*z*tilt,A_=a*Math.cos(turn)-b*Math.sin(turn),B_=a*Math.sin(turn)+b*Math.cos(turn);put(unit(c.map((v,i)=>v+u[i]*A_+w[i]*B_)),1.2+(core?.4:0),core?.95:lim(.85-r*.62,.15,1))}}
 heavens.fixed=o.length/6;
 // stars, near and far
 for(let i=0;i<5200;i++){const y=1-2*R(),a=R()*TAU,e=Math.sqrt(1-y*y),m=Math.pow(R(),9);put([e*Math.cos(a),y,e*Math.sin(a)],1.2+m*2.8,.3+.7*Math.min(1,m*1.6+R()*.35),1+R()*5)}
 // a shooting star is a row of dots the picture card slides along
 for(let i=0;i<46;i++)o.push(i/46,0,0,2.6*(1-i/52),1-i/50,-1);return new Float32Array(o)}
function sky(){const v0=gl.getParameter(gl.VERTEX_ARRAY_BINDING),p0=gl.getParameter(gl.CURRENT_PROGRAM);
 if(!back){const p=compile(`in vec3 d;in vec3 k;uniform vec2 res,ctr,cam;uniform float t,dpr,f;uniform vec3 bg,acc,acct,A,B;out vec3 col;
void main(){vec3 q=d;float v=k.y,s=k.x;if(k.z<0.){float u=t-d.x*.16;if(u<0.||u>1.){gl_Position=vec4(9.);return;}q=normalize(mix(A,B,u));v*=sin(3.14*clamp(t,0.,1.));}else if(k.z>0.)v*=.8+.2*sin(t*40.+k.z*9.);
float c=cos(cam.x),e=sin(cam.x);q=vec3(q.x*c+q.z*e,q.y,q.z*c-q.x*e);c=cos(cam.y);e=sin(cam.y);q=vec3(q.x,q.y*c-q.z*e,q.z*c+q.y*e);if(q.z>-.08){gl_Position=vec4(9.);return;}vec2 p=ctr+q.xy/-q.z*f;col=v<.6?mix(bg,acc,v/.6*.9):mix(acc,acct,(v-.6)/.4);gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,.999,1.);gl_PointSize=s*dpr;}`,'in vec3 col;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;o=vec4(col,1.);}'),L=heavens();
  back={p,u:spot(p,{}),v:gl.createVertexArray(),n:L.length/6,s:heavens.fixed};gl.bindVertexArray(back.v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,L,gl.STATIC_DRAW);for(const [k,o] of [['d',0],['k',12]]){const l=gl.getAttribLocation(p,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,o)}}
 const c=WS.cam,u=back.u,i=t/11|0,g=i*2.4,m=(t%11)/1.1;gl.useProgram(back.p);gl.bindVertexArray(back.v);gl.uniform2f(u.res,W,H);gl.uniform2f(u.ctr,W/2+c.px*.06,H*.46+c.py*.06);gl.uniform2f(u.cam,c.y,c.p);gl.uniform1f(u.t,m);gl.uniform1f(u.dpr,cv.width/W);gl.uniform1f(u.f,Math.max(W,H)*.34);gl.uniform3fv(u.bg,NIGHT);gl.uniform3fv(u.acc,COL.acc);gl.uniform3fv(u.acct,COL.acct);gl.uniform3f(u.A,Math.cos(g),-.75,Math.sin(g));gl.uniform3f(u.B,Math.cos(g+.6),-.3,Math.sin(g+.6));gl.depthMask(false);still_sky([c.y,c.p,c.px,c.py].map(v=>v.toFixed(4))+[W,H,cv.width,NIGHT,COL.acc,COL.acct],()=>gl.drawArrays(gl.POINTS,0,back.s));gl.drawArrays(gl.POINTS,back.s,back.n-back.s);gl.depthMask(true);plate_();gl.bindVertexArray(v0);gl.useProgram(p0)}
// the platform is solid: what is behind it does not shine through
let disc=null,shot=null;
// while the view stands still the faint dots are one stored picture, so they cost nothing to draw again
function still_sky(key,draw){if(!shot){const p=compile('out vec2 q;void main(){vec2 a=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=a*.5+.5;gl_Position=vec4(a,.9995,1.);}','in vec2 q;uniform sampler2D s;out vec4 o;void main(){o=texture(s,q);}');shot={p,v:gl.createVertexArray(),x:gl.createTexture(),f:gl.createFramebuffer(),w:0,h:0,last:'',has:''}}
 if(shot.has!==key){if(shot.last!==key){shot.last=key;return draw()}
  const f0=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindTexture(gl.TEXTURE_2D,shot.x);if(shot.w!==cv.width||shot.h!==cv.height){shot.w=cv.width;shot.h=cv.height;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shot.w,shot.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,shot.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shot.x,0);const c0=gl.getParameter(gl.COLOR_CLEAR_VALUE);gl.clearColor(...NIGHT,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(...c0);draw();gl.bindFramebuffer(gl.FRAMEBUFFER,f0);shot.has=key}
 gl.useProgram(shot.p);gl.bindVertexArray(shot.v);gl.bindTexture(gl.TEXTURE_2D,shot.x);gl.drawArrays(gl.TRIANGLES,0,3);gl.useProgram(back.p);gl.bindVertexArray(back.v)}
const side_=(L,Q_)=>{const o=[];for(let i=0;i<4;i++){const j=(i+1)%4,a=[L[i*2],L[i*2+1]],b=[L[j*2],L[j*2+1]];o.push(...a,...b,...Q_[j],...a,...Q_[j],...Q_[i])}gl.uniform3fv(disc.u.c,NIGHT.map((v,i)=>v+(COL.acc[i]-v)*.1));gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,24)};
function plate_(){if(WS.cam.e>.5)return;if(!disc){const p=compile('in vec2 a;uniform vec2 res;void main(){gl_Position=vec4(a.x/res.x*2.-1.,1.-a.y/res.y*2.,.998,1.);}','uniform vec3 c;out vec4 o;void main(){o=vec4(c,1.);}');disc={p,u:spot(p,{}),v:gl.createVertexArray(),b:gl.createBuffer()};gl.bindVertexArray(disc.v);gl.bindBuffer(gl.ARRAY_BUFFER,disc.b);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)}
 gl.useProgram(disc.p);gl.bindVertexArray(disc.v);gl.bindBuffer(gl.ARRAY_BUFFER,disc.b);gl.uniform2f(disc.u.res,W,H);for(const [y,k] of [[139,.1],[130,.045]]){const L=[];for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=WS.see([WS.PR*a,y,WS.PR*b]);L.push(q[0],q[1])}if(k===.1){const T_=[];for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=WS.see([WS.PR*a,130,WS.PR*b]);T_.push([q[0],q[1]])}side_(L,T_)}gl.uniform3fv(disc.u.c,NIGHT.map((v,i)=>v+(COL.acc[i]-v)*k));gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_FAN,0,4)}}
let NIGHT=[.02,.025,.035];

/* ---------- what you can say ---------- */
const THINGS_=q=>/^(?:ball|cube|rings?|fan)$/.test(q);
const ORDERS=[
 [/^(?:turn (?:yourself )?into|become|shape ?shift (?:in)?to|change (?:yourself )?into|transform into|show me yourself as|make yourself) (?:a |an |the )?(.+)$/,m=>{const x=m[1].trim();return turnInto(x)?`${x[0].toUpperCase()+x.slice(1)}`:`I do not know how to be ${/^[aeiou]/.test(x)?'an':'a'} ${x}`},m=>!THINGS_(m[1].trim())],
 [/^(?:transform|shape ?shift|change shape|(?:do )?something else|surprise me)$/,()=>{last_=(last_+1)%NAMES.length;const x=NAMES[last_];turnInto(x);return x[0].toUpperCase()+x.slice(1)}],
 [/^(?:turn back|go back to normal|be yourself|back to (?:a ball|normal))$/,()=>{fig=null;wake();return''}],
 [/^(?:(?:draw|get|grab|pull out|take out|give me|bring out|show me|i want|i need)(?: me)? )?(?:a |the |my )?(?:sword|blade|katana|saber|sabre)(?: up| on| out| please)?$/,()=>{const a=lead();if(!a?.h)return'Hold up a hand first';if(place==='home')return'Open Build first';if(rope)loose();if(!shut)call(a.h);wake();return''}],[/^(?:(?:put|drop|sheathe|lose|hide)(?: away)? (?:the |my )?(?:sword|blade|katana)(?: away| down)?|(?:sword|blade) (?:down|off|away)|put it away|sheathe it)$/,()=>{shut=null;wake();return''},()=>!!shut],
 [/^(?:let go|let it go|drop it|release)(?: of it)?$/,()=>{loose();return'Let go'},()=>!!rope],
 [/^(?:throw|fire|shoot) (?:some)?(?:things|thing|stuff|something|blocks|boxes) at me$|^attack me$/,()=>throw_(true)],[/^(?:stop throwing(?: things| stuff)?(?: at me)?|that's enough|truce)$/,()=>throw_(false),()=>!!inc],
 [/^freeze(?: time| everything| it)?$|^stop time$/,()=>{if(!WS.loose()&&!inc)return'Nothing is moving';held=false;WS.hush(true);return'Frozen'},()=>board()&&(WS.loose()||inc)],[/^(?:unfreeze|resume|carry on|keep going|go|start time)$/,()=>{held=false;WS.hush(false);return''},()=>WS.froze()],
 [/^(?:take (?:it|that|everything|them)(?: all)? off(?: my arm)?|(?:clear|empty) my arm|take off (?:my )?(?:arm|suit|everything|it))$/,m=>{if(!wornL().length)return'There is nothing on your arm';if(/every|all|them|clear|empty|suit/.test(m.input))st.worn=[];else st.worn.splice(lim(lastArm,0,st.worn.length-1),1);lastArm=st.worn.length-1;saveState();wake();return st.worn.length?'Took one off':'Your arm is empty'}],
 [/^(?:make it|it should|it|that|make that|have it|let it) (?:a |into a )?(shoots?|shooter|blaster|cannon|launcher|springs?|punch(?:es)?|fist|fans?|blows?|wind)(?: things| air| stuff)?$/,m=>{const p=wornL()[lim(lastArm,0,wornL().length-1)];p.does=/spring|punch|fist/.test(m[1])?'spring':/fan|blow|wind/.test(m[1])?'fan':'shoot';clouds.delete(p);saveState();wake();return DOES[p.does]},()=>wornL().length>0],
 [/^(?:shoot|blast|use it|use my arm|open fire)(?: it| that| them)?$/,()=>{if(!board())return'Open Build first';const L=WS.parts().filter(WS.isSolid),p=WS.chosen()[0]||L[0];if(!p)return'Add something to shoot at first';const q=WS.see(p.o);test_={x:q[0],y:q[1],t:now,end:now+(wornL().every(p=>p.does!=='fan')?1.2:1.8)};wake();return''}]];
const leave=()=>{shut=null;loose();pts_=palm_=test_=null;if(held){held=false;WS.hush(false)}};
return{tick,paint,sky,read,dock,wear,throwing,moving,leave,ORDERS,lead,turnInto,away:()=>away?place==='home'?1:.8:0,unload(){prog=back=disc=shot=null},night:c=>{NIGHT=c},form:()=>form,armed:id=>{if(!shut)return false;if(id===undefined||shut.grip===id)return shut.grip!==null;const q=hands_.find(q=>q.id===id);return shut.grip===null&&!!q&&nigh_(q.J)},blade:()=>blade,clasp,covered,rope:()=>rope,limb,state:()=>({form,shut,rope,inc,n,palm_,aim_})}
})();
