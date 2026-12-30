/* The realistic look of the games in Play. three.js puts the triangles on the screen; this file adds what makes them look real:
   light that comes from a picture of the sky or the room, surfaces made of noise instead of photos, haze, a glow on bright things, and the colours of film.
   Nothing here runs until a game starts, and it is all thrown away a minute after you leave Play. */
window.REAL=(()=>{
const T=window.THREE;let r=null,cv_=null,RT=null,scale=1,slow_=0,fast_=0,W_=0,H_=0;const made={},V3=(x,y,z)=>new T.Vector3(x,y,z);
// shared by every surface: the sun, the haze and the clock
const U={uSun:{value:V3(.4,.5,.6).normalize()},uFog:{value:new T.Vector4(.002,.02,0,1)},uFogC:{value:V3(.6,.7,.8)},uFogS:{value:V3(1,.8,.5)},uT:{value:0}};

/* ---------- noise that repeats without a seam ---------- */
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fbm(vec2 p,float per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
float ridge(vec2 p,float per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){float n=1.-abs(2.*vn(p,per)-1.);s+=a*n*n;p*=2.;per*=2.;a*=.5;}return s;}
vec3 cell(vec2 p,float per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(mod(i+g,per)),q=g+o-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h1(mod(i+g,per)+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}`;
const full=new T.BufferGeometry();full.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));full.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
const flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1),flat=new T.Mesh(full,null);flat.frustumCulled=false;const flatScene=new T.Scene();flatScene.add(flat);
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(fs,u={},o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,...o});
const run=(m,to)=>{flat.material=m;r.setRenderTarget(to);r.render(flatScene,flatCam)};
// a surface made on the graphics chip. px(uv) gives the colour. it repeats, and it stays sharp up close and calm far away
function tex(size,body,o={}){const t=new T.WebGLRenderTarget(size,o.h||size,{type:o.half?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,depthBuffer:false,anisotropy:8});const m=pass(`varying vec2 vUv;${NOISE}\n${body}\nvoid main(){gl_FragColor=px(vUv);}`);run(m,t);r.setRenderTarget(null);m.dispose();return t.texture}
// the same, from a height: red, green and blue are the slope, alpha is the height
const bump=(size,ht,k=1,o)=>tex(size,`${ht}\nvec4 px(vec2 u){float e=1./${size}.,h=ht(u),x=ht(u+vec2(e,0.))-h,y=ht(u+vec2(0.,e))-h;vec3 n=normalize(vec3(-x,-y,e*${(1/k).toFixed(4)}));return vec4(n*.5+.5,h);}`,o);

/* ---------- surfaces ---------- */
const FOG=`vec3 d_=vW-cameraPosition;float L_=max(length(d_),.001);d_/=L_;float q_=d_.y*uFog.y;q_=abs(q_)<1e-4?1e-4:q_;float a_=uFog.x*exp(-max(cameraPosition.y-uFog.z,-40.)*uFog.y)*(1.-exp(-clamp(L_*q_,-20.,20.)))/q_;
 float f_=1.-exp(-max(a_,0.));vec3 c_=mix(uFogC,uFogS,pow(max(dot(d_,uSun),0.),6.)*uFog.w);`;
const HEAD='uniform vec3 uSun,uFogC,uFogS;uniform vec4 uFog;uniform float uT;varying vec3 vW;\n';
// every material goes through here: haze, plus whatever the game wants to add. v and f are [marker, text] pairs
function mat(m,o={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u);let v=s.vertexShader,f=s.fragmentShader;
  v=v.replace('#include <common>',`#include <common>\n${HEAD}${o.vh||''}`).replace('#include <project_vertex>',`${o.vp||''}\n#include <project_vertex>\nvec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvW=(modelMatrix*w_).xyz;`);
  f=f.replace('#include <common>',`#include <common>\n${HEAD}${o.fh||''}`).replace('#include <fog_fragment>',o.nofog?'':`{${FOG}gl_FragColor.rgb=mix(gl_FragColor.rgb,c_,f_);}`);
  for(const [a,b] of o.v||[]){if(!v.includes(a))console.error('no marker '+a);v=v.replace(a,b)}for(const [a,b] of o.f||[]){if(!f.includes(a))console.error('no marker '+a);f=f.replace(a,b)}s.vertexShader=v;s.fragmentShader=f};const k=o.key||String(++keyN);m.customProgramCacheKey=()=>k;return m}
let keyN=0;
const std=(p,o)=>mat(new T.MeshStandardMaterial(p),o),phys=(p,o)=>mat(new T.MeshPhysicalMaterial(p),o);
// three pictures of the surface, one from each side, blended: nothing stretches however the rock is shaped. nm is slope and height, k is how rough it is
const TRI=`uniform sampler2D tN,tA;uniform vec2 tS;varying vec3 vO,vON;vec3 tw(){vec3 w=pow(abs(normalize(vON)),vec3(5.));return w/(w.x+w.y+w.z);}
vec4 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
vec3 triN(sampler2D t,vec3 p,vec3 w,vec3 n,float k){vec2 a=(texture2D(t,p.zy).xy*2.-1.)*k,b=(texture2D(t,p.xz).xy*2.-1.)*k,c=(texture2D(t,p.xy).xy*2.-1.)*k;return normalize(n+vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z);}`;

/* ---------- shapes: a solid described by how far away its skin is, turned into triangles ---------- */
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*h*k/6};
const cone=(p,a,b,ra,rb)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2],h=Math.max(0,Math.min(1,(u*x+v*y+w*z)/(x*x+y*y+z*z||1e-9)));return Math.hypot(u-x*h,v-y*h,w-z*h)-(ra+(rb-ra)*h)};
function net(f,lo,hi,c){const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/c)+1),[X,Y,Z]=N,g=new Float32Array(X*Y*Z),at=(i,j,k)=>i+X*(j+Y*k);for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)g[at(i,j,k)]=f([lo[0]+i*c,lo[1]+j*c,lo[2]+k*c]);
 const id=new Int32Array(X*Y*Z).fill(-1),P=[],I=[];for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let m=0,sx=0,sy=0,sz=0,n=0;const v=[];for(let q=0;q<8;q++){v[q]=g[at(i+(q&1),j+(q>>1&1),k+(q>>2))];if(v[q]<0)m|=1<<q}if(m===0||m===255)continue;for(let a=0;a<8;a++)for(const b of[a|1,a|2,a|4]){if(b===a||(v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t;n++}id[at(i,j,k)]=P.length/3;P.push(lo[0]+(i+sx/n)*c,lo[1]+(j+sy/n)*c,lo[2]+(k+sz/n)*c)}
 const face=(a,b,d,e,flip)=>{if(a<0||b<0||d<0||e<0)return;flip?I.push(a,d,b,a,e,d):I.push(a,b,d,a,d,e)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const o=g[at(i,j,k)]<0;if(o!==g[at(i+1,j,k)]<0)face(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!o);if(o!==g[at(i,j+1,k)]<0)face(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!o);if(o!==g[at(i,j,k+1)]<0)face(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!o)}
 const M=new Float32Array(P.length),e=c*.35;for(let q=0;q<P.length;q+=3){for(let w=0;w<2;w++){const p=[P[q],P[q+1],P[q+2]],d=f(p),n=[f([p[0]+e,p[1],p[2]])-f([p[0]-e,p[1],p[2]]),f([p[0],p[1]+e,p[2]])-f([p[0],p[1]-e,p[2]]),f([p[0],p[1],p[2]+e])-f([p[0],p[1],p[2]-e])],l=Math.hypot(...n)||1;for(let i=0;i<3;i++){M[q+i]=n[i]/l;if(!w)P[q+i]-=n[i]/l*d*.9}}}
 return geo(P,M,I)}
function geo(P,N,I,uv){const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(P instanceof Float32Array?P:new Float32Array(P),3));if(N)b.setAttribute('normal',new T.BufferAttribute(N instanceof Float32Array?N:new Float32Array(N),3));if(uv)b.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));if(I)b.setIndex(new T.BufferAttribute(P.length/3>65535?new Uint32Array(I):new Uint16Array(I),1));if(!N)b.computeVertexNormals();return b}
// how much sky each point of a shape can see, worked out once and kept with the shape
function shade(g,hit,n=20,far=1){const P=g.attributes.position.array,N=g.attributes.normal.array,m=P.length/3,a=new Float32Array(m);for(let i=0;i<m;i++){let s=0;for(let j=0;j<n;j++){const y=1-2*(j+.5)/n,q=Math.sqrt(1-y*y),h=j*2.39996+i;let d=[N[i*3]+q*Math.cos(h)*.95,N[i*3+1]+y*.95,N[i*3+2]+q*Math.sin(h)*.95];const l=Math.hypot(...d);d=d.map(v=>v/l);let o=1;for(let k=1;k<=4;k++){const t=far*k*k/16,p=[P[i*3]+d[0]*t,P[i*3+1]+d[1]*t,P[i*3+2]+d[2]*t];if(hit(p)<t*.12-.0001*far)o=Math.min(o,(k-1)/5)}s+=o}a[i]=s/n}g.setAttribute('ao',new T.BufferAttribute(a,1));return g}
const AO={vh:'attribute float ao;varying float vAO;',vp:'vAO=ao;',fh:'varying float vAO;',f:[['#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAO;reflectedLight.indirectSpecular*=mix(1.,vAO,.8);reflectedLight.directDiffuse*=mix(1.,vAO,.35);']]};

/* ---------- the sky or the room, as light. pictures are kept in a curve that can hold bright things: v = sqrt(x / (x + 1)) ---------- */
const UNPACK='vec3 unpack(vec3 v){v*=v;return v/max(1.-v,.004);}';
const equi='vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}';
async function sky(url,o={}){const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return skyOf(t,o)}
function skyOf(t,o={}){const e=new T.WebGLRenderTarget(512,256,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping}),m=pass(`varying vec2 vUv;uniform sampler2D t;${UNPACK}void main(){vec3 c=vec3(0.);for(int i=0;i<16;i++)c+=unpack(textureLod(t,vUv+(vec2(i%4,i/4)-1.5)/vec2(2048.,1024.),1.).rgb);gl_FragColor=vec4(min(c/16.,vec3(${(o.cap||30).toFixed(1)})),1.);}`,{t:{value:t}});run(m,e);r.setRenderTarget(null);e.texture.mapping=T.EquirectangularReflectionMapping;const g=new T.PMREMGenerator(r),env=g.fromEquirectangular(e.texture).texture;e.dispose();m.dispose();
 const dome=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:t},k:{value:o.k||1},haze:{value:0},uFogC:U.uFogC,low:{value:o.low||0}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform sampler2D t;uniform float k,haze,low;uniform vec3 uFogC;${equi}${UNPACK}void main(){vec2 u=eq(normalize(d));vec2 a=dFdx(u),b=dFdy(u);if(abs(a.x)>.5)a.x=0.;if(abs(b.x)>.5)b.x=0.;vec3 c=unpack(textureGrad(t,u,a,b).rgb)*k;float y=normalize(d).y;gl_FragColor=vec4(mix(c,uFogC,clamp(haze*(1.25-.5*max(y,0.))+low*smoothstep(.06,-.02,y),0.,1.)),1.);}`}));dome.frustumCulled=false;dome.renderOrder=-10;return{env,dome,tex:t}}

/* ---------- the picture: drawn bright, then finished like film ---------- */
let P=null;const LV=5;
function size(w,h){const px=Math.min(1.5,Math.max(.7,Math.sqrt(1.5e6/(w*h))))*scale,a=Math.max(320,Math.round(w*px)),b=Math.max(200,Math.round(h*px));if(RT&&a===W_&&b===H_)return;W_=a;H_=b;drop();r.setSize(a,b,false);
 const d=new T.DepthTexture(a,b,T.UnsignedIntType);RT=new T.WebGLRenderTarget(a,b,{type:T.HalfFloatType,samples:4,depthTexture:d});RT.b=[];for(let i=0,x=a>>1,y=b>>1;i<LV;i++,x>>=1,y>>=1)RT.b.push(new T.WebGLRenderTarget(Math.max(2,x),Math.max(2,y),{type:T.HalfFloatType,depthBuffer:false}));RT.o=new T.WebGLRenderTarget(a>>1,b>>1,{depthBuffer:false});RT.d=new T.WebGLRenderTarget(a>>1,b>>1,{type:T.HalfFloatType,depthBuffer:false})}
function drop(){if(!RT)return;RT.b.forEach(x=>x.dispose());RT.o.dispose();RT.d.dispose();RT.depthTexture.dispose();RT.dispose();RT=null}
const v2=()=>({value:new T.Vector2()}),tx=()=>({value:null});
function passes(){const LIN='float lin(float z){return near*far/(far-z*(far-near));}';P={
 down:pass('varying vec2 vUv;uniform sampler2D t;uniform vec2 s;uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(t,vUv+o*s).rgb,vec3(60.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625;if(first>.5)c=c/max(1.-max(c.r,max(c.g,c.b)),.02);gl_FragColor=vec4(c,1.);}',{t:tx(),s:v2(),first:{value:0}}),
 up:pass('varying vec2 vUv;uniform sampler2D t;uniform vec2 s;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,vUv+vec2(cos(a),sin(a))*s).rgb*.125+texture2D(t,vUv+vec2(cos(a+.785),sin(a+.785))*s*1.4).rgb*.0625;}gl_FragColor=vec4(c*.85,1.);}',{t:tx(),s:v2()},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true}),
 // corners and gaps get less light
 ao:pass(`varying vec2 vUv;uniform sampler2D z;uniform vec2 s;uniform float near,far,f,rad;uniform mat4 ip;${LIN}vec3 vp(vec2 u){float d=lin(texture2D(z,u).x);vec4 q=ip*vec4(u*2.-1.,1.,1.);q.xyz/=q.w;return q.xyz/-q.z*d;}
  void main(){vec3 p=vp(vUv);if(-p.z>rad*90.){gl_FragColor=vec4(1.);return;}vec3 a=vp(vUv+vec2(s.x,0.))-p,b=p-vp(vUv-vec2(s.x,0.)),c=vp(vUv+vec2(0.,s.y))-p,e=p-vp(vUv-vec2(0.,s.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;float R=clamp(rad*f/-p.z,.004,.16);for(int i=0;i<10;i++){float k=(float(i)+g)/10.,h=(float(i)+g)*2.39996;vec2 u=vUv+vec2(cos(h)*s.x/s.y,sin(h))*R*sqrt(k);vec3 w=vp(u)-p;float d=length(w);o+=max(0.,dot(n,w)/max(d,1e-4)-.12)*smoothstep(1.,0.,d/(rad*1.6));}
  gl_FragColor=vec4(clamp(1.-o*.2,0.,1.));}`,{z:tx(),s:v2(),near:{value:.1},far:{value:100},f:{value:1},rad:{value:.4},ip:{value:new T.Matrix4()}}),
 // things in front of or behind what matters go soft
 dof:pass(`varying vec2 vUv;uniform sampler2D t,z;uniform vec2 s;uniform float near,far,at,k,most,front;${LIN}float co(vec2 u){float d=lin(texture2D(z,u).x);return clamp(abs(d-at)/d*(d<at?front:1.)*k,0.,1.);}void main(){float c=co(vUv);vec3 a=vec3(0.);float w=0.;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<26;i++){float q=(float(i)+g)/26.,h=(float(i)+g)*2.39996;vec2 u=vUv+vec2(cos(h),sin(h))*sqrt(q)*c*most*s;float m=i==0?1.:max(.02,co(u));vec3 e=min(texture2D(t,u).rgb,vec3(14.));a+=e*m;w+=m;}gl_FragColor=vec4(a/w,c);}`,{t:tx(),z:tx(),s:v2(),near:{value:.1},far:{value:100},at:{value:5},k:{value:0},most:{value:14},front:{value:1}}),
 end:pass(`varying vec2 vUv;uniform sampler2D t,b,o,z,d;uniform vec2 s;uniform vec3 sun,tint,low,high;uniform float ex,bl,ao,t0,vig,rush,rays,con,sat,near,far,dk,fl,clear_;${LIN}
  // the curve film uses: colours fade towards white instead of clipping
  vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;float l=dot(v,vec3(.2126,.7152,.0722));v=l+sat*(pow(max(v,0.),vec3(con))-l);v=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;return max(v,0.);}
  void main(){vec2 u=vUv,c=u-.5;vec4 a4=texture2D(t,u);float al=clear_>.5?clamp(a4.a,0.,1.):1.;if(al<.004){gl_FragColor=vec4(0.);return;}vec3 a=a4.rgb/al;if(rush>.001){a*=.34;for(int i=1;i<7;i++)a+=texture2D(t,u-c*rush*float(i)*.012*dot(c,c)*4.).rgb*.11;}
  if(dk>0.){vec4 q=texture2D(d,u);a=mix(a,q.rgb,smoothstep(.04,.22,q.a));}
  if(ao>0.){float k=0.;for(int i=0;i<4;i++)k+=texture2D(o,u+(vec2(i&1,i>>1)-.5)*s*2.2).r;a*=mix(1.,k*.25,ao);}
  a=mix(a,texture2D(b,u).rgb,bl);
  if(rays>.001){vec2 e=sun.xy-u;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),k=0.;for(int i=0;i<18;i++){vec2 q=u+e*(float(i)+g)/18.*.9;k+=step(.99999,texture2D(z,q).x)*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*(1.-float(i)/22.);}float l=length(e*vec2(s.y/s.x,1.));a+=tint*rays*k/18.*exp(-l*2.1);}
  a*=ex;a+=fl;a=agx(a);a=pow(a,vec3(2.2));float l=dot(a,vec3(.2126,.7152,.0722));a*=mix(low,high,smoothstep(0.,.75,l));a*=1.-vig*smoothstep(.1,.72,dot(c,c)*1.7);a=pow(max(a,0.),vec3(1./2.2));a+=(fract(sin(dot(gl_FragCoord.xy+t0*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(clamp(a,0.,1.)*al,al);}`,
  {t:tx(),b:tx(),o:tx(),z:tx(),d:tx(),s:v2(),sun:{value:V3(.5,.5,0)},tint:{value:V3(1,.8,.5)},low:{value:V3(1,1,1)},high:{value:V3(1,1,1)},ex:{value:1},bl:{value:.06},ao:{value:0},t0:{value:0},vig:{value:.5},rush:{value:0},rays:{value:0},con:{value:1.1},sat:{value:1.15},near:{value:.1},far:{value:100},dk:{value:0},fl:{value:0},clear_:{value:0}})}}
function draw(scene,cam,o={}){const t0=performance.now(),E=P.end.uniforms;cam.aspect=W/H;cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uT.value=(o.t||0)%4000;scene.userData.before?.();r.setRenderTarget(RT);r.render(scene,cam);r.shadowMap.autoUpdate=true;const px=E.s.value.set(1/W_,1/H_);
 E.near.value=cam.near;E.far.value=cam.far;E.z.value=RT.depthTexture;E.t.value=RT.texture;
 if(o.ao){const u=P.ao.uniforms;u.z.value=RT.depthTexture;u.s.value.set(2/W_,2/H_);u.near.value=cam.near;u.far.value=cam.far;u.rad.value=o.rad||.4;u.f.value=cam.projectionMatrix.elements[5]/2;u.ip.value.copy(cam.projectionMatrixInverse);run(P.ao,RT.o);E.o.value=RT.o.texture}E.ao.value=o.ao||0;
 if(o.dof){const u=P.dof.uniforms;u.t.value=RT.texture;u.z.value=RT.depthTexture;u.s.value.copy(px);u.near.value=cam.near;u.far.value=cam.far;u.at.value=o.focus||5;u.front.value=o.front??1;u.k.value=o.dof;u.most.value=(o.most||.013)*H_;run(P.dof,RT.d);E.d.value=RT.d.texture}E.dk.value=o.dof?1:0;
 let src=RT.texture,w=W_,h=H_;RT.b.forEach((b,i)=>{P.down.uniforms.t.value=src;P.down.uniforms.s.value.set(1/w,1/h);P.down.uniforms.first.value=i?0:1;run(P.down,b);src=b.texture;w=b.width;h=b.height});r.autoClear=false;for(let i=LV-1;i>0;i--){P.up.uniforms.t.value=RT.b[i].texture;P.up.uniforms.s.value.set(1/RT.b[i].width,1/RT.b[i].height);run(P.up,RT.b[i-1])}r.autoClear=true;E.b.value=RT.b[0].texture;
 E.bl.value=o.bloom??.05;E.ex.value=o.ex||1;E.t0.value=still?0:Math.random();E.vig.value=o.vig??.45;E.rush.value=still?0:o.rush||0;E.con.value=o.con||1.12;E.sat.value=o.sat||1.15;E.fl.value=o.flash||0;E.clear_.value=o.clear?1:0;if(o.low)E.low.value.set(...o.low);if(o.high)E.high.value.set(...o.high);
 let ray=0;if(o.rays){const q=U.uSun.value.clone().multiplyScalar(500).add(cam.position).project(cam),f=U.uSun.value.dot(cam.getWorldDirection(new T.Vector3()));if(f>.05){E.sun.value.set(q.x*.5+.5,q.y*.5+.5,0);ray=o.rays*Math.min(1,f*2);if(o.ray)E.tint.value.set(...o.ray)}}E.rays.value=ray;run(P.end,null)}
// if the Mac cannot keep up the picture gets a little softer, and sharper again when there is time to spare
function pace(ms){if(ms>21)slow_++;else slow_=Math.max(0,slow_-.5);if(ms<17.6)fast_++;else fast_=0;if(slow_>24&&scale>.6){scale*=.88;slow_=0;fast_=-600;size(W,H)}else if(fast_>900&&scale<1){scale=Math.min(1,scale*1.08);fast_=0;size(W,H)}}

/* ---------- starting and stopping ---------- */
const MAKE={};let on='',gone=0;
function boot(){clearTimeout(gone);if(r)return;cv_=document.createElement('canvas');cv_.id='rv';cv_.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;display:none;pointer-events:none';document.getElementById('c')?.after(cv_);if(!cv_.isConnected)document.body.prepend(cv_);
 r=new T.WebGLRenderer({canvas:cv_,antialias:false,alpha:true,depth:false,stencil:false,powerPreference:'high-performance'});r.setClearColor(0,0);r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.info.autoReset=true;cv_.addEventListener('webglcontextlost',e=>{e.preventDefault();free()});passes()}
// gets a game ready. it answers at once if that was done before
function ready(id){if(made[id]?.ok)return true;boot();made[id]??=(async()=>{const m=await MAKE[id](API);made[id]=Object.assign(m,{ok:1});m.scene&&r.compile(m.scene,m.cam);wake()})().catch(e=>{console.error(e);made[id]={ok:1,bad:e,scene:new T.Scene(),cam:new T.PerspectiveCamera(),step(){}}});return false}
function show(id){on=id;clearTimeout(gone);if(cv_)cv_.style.display=id?'block':'none';document.documentElement.toggleAttribute('data-real',!!id&&!made[id]?.clear);if(!id&&r)gone=setTimeout(free,60000)}
function paint(id,s,dt){if(!made[id]?.ok||!r)return;if(on!==id)show(id);size(W,H);const m=made[id];const o=m.step(s,dt)||{};o.clear=m.clear;draw(m.scene,m.cam,o)}
function free(){if(!r)return;for(const k in made)delete made[k];drop();const q=r;r=null;P=null;on='';REAL.people?.reset();REAL.kit?.reset?.();try{q.dispose();q.forceContextLoss()}catch{}cv_?.remove();cv_=null;if(!document.querySelector('.felt'))document.documentElement.removeAttribute('data-real')}
// the games keep their own camera. this copies it
function look(c,o){c.position.set(o.x,o.y,o.z);c.rotation.set(o.pitch,-o.yaw,-o.roll,'YXZ');c.fov=2*Math.atan(H/2/o.f)*180/Math.PI}
// the shadow picture moves in whole dots of its own, or every shadow edge crawls while you move
const sr_=V3(),su_=V3();function sunAt(l,p,d,far){const c=l.shadow.camera,t=(c.right-c.left)/l.shadow.mapSize.x,o=V3(...p);sr_.set(0,1,0).cross(d).normalize();su_.crossVectors(d,sr_);const a=o.dot(sr_),b=o.dot(su_);o.addScaledVector(sr_,Math.round(a/t)*t-a).addScaledVector(su_,Math.round(b/t)*t-b);l.target.position.copy(o);l.position.copy(o).addScaledVector(d,far)}
const API={look,sunAt,T,U,V3,tex,bump,mat,std,phys,TRI,NOISE,smin,cone,net,geo,shade,AO,sky,skyOf,pass,run,UNPACK,equi,get r(){return r}};
return{MAKE,API,boot,ready,show,paint,pace,free,size,draw,ok:id=>!!made[id]?.ok,on:()=>on,made,scale:()=>scale}
})();
