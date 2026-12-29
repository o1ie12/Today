/* Web swing, as it looks: floating rock with moss and pines above a sea of cloud, and your own two gloves. */
REAL.MAKE.swing=async A=>{const {T,U,V3,TRI,AO,std,phys,tex,bump,NOISE}=A,{V,lim,mix,ease,near,TAU,cam:C}=PLAY,K=REAL.kit;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.06,1500),sky=await A.sky('real/sky-peaks.jpg',{k:1,cap:24});scene.add(sky.dome);scene.environment=sky.env;scene.environmentIntensity=.8;
const SUN=V3(.8,.5,-.06).normalize(),sun=new T.DirectionalLight(new T.Color(1,.83,.62),7.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:420});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;scene.add(sun,sun.target);
/* rock */
const tN=bump(1024,'float ht(vec2 u){vec2 w=vec2(fbm(u*5.,5.,4),fbm(u*5.+3.1,5.,4))*.18;float a=ridge(u*4.+w*4.,4.,7),b=fbm(u*22.,22.,5);vec3 c=cell(u*7.+w*5.,7.);return a*.62+b*.22+min((c.y-c.x)*2.2,1.)*.24;}',.085),
 tA=tex(1024,'vec4 px(vec2 u){float a=fbm(u*6.,6.,6),b=fbm(u*31.,31.,4),c=ridge(u*3.+a,3.,5);return vec4(a,b,c,1.);}');
const FB='float strata(vec3 p){return texture2D(tA,vec2(p.y*.021+.02*sin(p.x*.13+p.z*.1),.37)).x;}';
const rockM=std({roughness:.93,metalness:0},{u:{tN:{value:tN},tA:{value:tA}},vh:'varying vec3 vO,vON;'+AO.vh,vp:'vAO=ao;vO=position*length(modelMatrix[0].xyz);vON=objectNormal;',fh:TRI.replace('uniform vec2 tS;','')+AO.fh+FB+'vec3 rN;float rM,rH;',f:[AO.f[0],
 ['#include <map_fragment>',`vec3 w_=tw(),n0=normalize(vON);vec4 A1=tri(tA,vO*.045,w_),A2=tri(tA,vO*.31,w_);float far_=smoothstep(140.,30.,length(vW-cameraPosition));
  rN=triN(tN,vO*.062,w_,n0,1.5);if(far_>0.)rN=normalize(rN+(triN(tN,vO*.47+.3,w_,n0,1.)-n0)*far_*.8);float H=tri(tN,vO*.062,w_).a;rH=H;
  vec3 c=mix(vec3(.17,.145,.12),vec3(.43,.37,.29),smoothstep(.25,.75,A1.x*.7+A2.y*.35));c=mix(c,vec3(.36,.24,.155),smoothstep(.45,.7,strata(vO))*.6);c*=mix(.55,1.18,smoothstep(.2,.85,H));c*=mix(1.,.62,smoothstep(.55,.25,A1.z)*(1.-abs(n0.y)));
  rM=smoothstep(.34,.62,rN.y+(A2.x-.5)*.8+(A1.x-.5)*.7);vec3 g=mix(vec3(.045,.075,.018),vec3(.16,.19,.05),A2.y*A2.x*2.2);g=mix(g,vec3(.23,.2,.075),smoothstep(.5,.75,A1.y));c=mix(c,g,rM);rN=normalize(mix(rN,n0+(rN-n0)*.6,rM));diffuseColor.rgb=c*mix(.6,1.,vAO);`],
 ['#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.72,.95,rH),1.,rM);'],['#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(rN,0.)).xyz);']]});
// smooth noise in three directions, for the shape itself
const hsh=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)},vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;const a=x*x*(3-2*x),b=y*y*(3-2*y),c=z*z*(3-2*z),L=(p,q,t)=>p+(q-p)*t;return L(L(L(hsh(i,j,k),hsh(i+1,j,k),a),L(hsh(i,j+1,k),hsh(i+1,j+1,k),a),b),L(L(hsh(i,j,k+1),hsh(i+1,j,k+1),a),L(hsh(i,j+1,k+1),hsh(i+1,j+1,k+1),a),b),c)};
const rid=(p,f,o)=>{let s=0,a=.5;for(let i=0;i<o;i++){const n=1-Math.abs(2*vn(p[0]*f+i*7,p[1]*f*.75,p[2]*f)-1);s+=a*n*n;f*=2.03;a*=.5}return s};
const form=(d,v)=>1+.17*Math.sin(d[0]*3.1+v*2)+.13*Math.sin(d[1]*4.3+d[2]*2.1+v)+.09*Math.sin(d[2]*7.7+d[0]*5+v*3)+.04*Math.sin(d[1]*17+d[0]*13);
const skin=(d,v)=>{const b=form(d,v),q=[d[0]*b+v*5,d[1]*b,d[2]*b],r=rid(q,1.6,5),y=q[1]*7+r*1.6,led=Math.abs(y-Math.floor(y)-.5)*2;return b*(.87+.2*r+.035*led*(1-Math.abs(d[1])))};
function rock(v,n){const P=[],N=[],I=[],O=[],at=d=>{const r=skin(d,v);return[d[0]*r,d[1]*r,d[2]*r]};for(let f=0;f<6;f++){const o=P.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=Math.tan((i/n*2-1)*Math.PI/4),b=Math.tan((j/n*2-1)*Math.PI/4),d=V.norm([[1,b,-a],[-1,b,a],[a,1,-b],[a,-1,b],[a,b,1],[-a,b,-1]][f]),p=at(d),X=V.norm(V.cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),Y=V.cross(d,X),e=1.2/n;let m=V.norm(V.cross(V.sub(at(V.norm(V.add(d,X,e))),at(V.norm(V.add(d,X,-e)))),V.sub(at(V.norm(V.add(d,Y,e))),at(V.norm(V.add(d,Y,-e))))));if(V.dot(m,d)<0)m=V.mul(m,-1);P.push(...p);N.push(...m);O.push(lim((skin(d,v)/form(d,v)-.93)*7+.45,.12,1)*lim(.75+m[1]*.35,.35,1))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=o+j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}}const g=A.geo(P,N,I);g.setAttribute('ao',new T.BufferAttribute(new Float32Array(O),1));return g}
/* pines on the flat parts, one mesh for each kind of rock */
function pines(v){const P=[],N=[],Cc=[],I=[];let s=v*991+7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let k=0,m=0;k<2600&&m<64;k++){const y=.45+.55*R(),a=R()*TAU,q=Math.sqrt(1-y*y),d=[q*Math.cos(a),y,q*Math.sin(a)],r=skin(d,v),p=V.mul(d,r),X=V.norm(V.cross(d,[1,.1,0])),Y=V.cross(d,X),A_=V.mul(V.norm(V.add(d,X,.05)),skin(V.norm(V.add(d,X,.05)),v)),B=V.mul(V.norm(V.add(d,Y,.05)),skin(V.norm(V.add(d,Y,.05)),v)),n=V.norm(V.cross(V.sub(A_,p),V.sub(B,p)));if(Math.abs(n[1])<.72||vn(p[0]*3+v*3,p[1]*3,p[2]*3)<.42)continue;m++;const h=.13+.19*R(),w=h*(.17+.06*R()),lean=[(R()-.5)*.1,1,(R()-.5)*.1],tone=.6+.6*R(),b=V.add(p,[0,-.02,0]);
  for(let l=0;l<7;l++){const f=l/7,y0=b[1]+h*(.13+f*.8),rr=w*(1-f)**.85*1.05+.003,o=P.length/3,M=11;for(let i=0;i<=M;i++){const g=i/M*TAU+l*2.1,j=i%2?.62+.2*R():1+.15*R(),x=Math.cos(g)*rr*j,z=Math.sin(g)*rr*j;P.push(b[0]+x+lean[0]*h*f,y0-(i%2?0:h*.055),b[2]+z+lean[2]*h*f);const u=V.norm([Math.cos(g),.55,Math.sin(g)]);N.push(...u);const c=tone*(i%2?.5:1);Cc.push(.05*c,.085*c,.028*c)}P.push(b[0]+lean[0]*h*f,y0+h*.21,b[2]+lean[2]*h*f);N.push(0,1,0);Cc.push(.02*tone,.035*tone,.012*tone);for(let i=0;i<M;i++)I.push(o+i,o+M+1,o+i+1)}}
 const g=A.geo(P,N,I);g.setAttribute('color',new T.BufferAttribute(new Float32Array(Cc),3));return g}
const pineM=std({vertexColors:true,roughness:1,side:T.DoubleSide,envMapIntensity:.7},{vp:'transformed.x+=sin(uT*1.7+position.x*40.)*.0012;'});
const HI=[],LO=[],PI=[];for(let v=0;v<5;v++){HI.push(rock(v,46));LO.push(rock(v,18));PI.push(pines(v));await new Promise(r=>setTimeout(r))}
const pool=[];const boulder=i=>pool[i]??=(()=>{const m=new T.Mesh(LO[0],rockM),p=new T.Mesh(PI[0],pineM);m.castShadow=m.receiveShadow=p.castShadow=p.receiveShadow=true;m.add(p);m.p=p;scene.add(m);return m})();
/* rings to fly through */
const ringG=new T.TorusGeometry(8.9,.17,14,120),ringM=std({color:0x1a0a04,emissive:new T.Color(1,.42,.12),emissiveIntensity:7,roughness:.4}),rimG=new T.TorusGeometry(9.35,.1,10,120),rimM=std({color:0xb9b3a8,metalness:1,roughness:.28}),rings=[0,1,2,3,4,5].map(()=>{const g=new T.Group();g.add(new T.Mesh(ringG,ringM),new T.Mesh(rimG,rimM));scene.add(g);return g});
/* the gloves */
const weave=bump(512,'float ht(vec2 u){vec2 p=u*56.;float o=mod(floor(p.y),2.)*.5;vec2 f=fract(p+vec2(o,0.))-.5;return smoothstep(.62,.05,length(f*vec2(1.,1.2)))*.8+fbm(u*90.,90.,2)*.25;}',.022),tW=tex(512,'vec4 px(vec2 u){vec3 c=cell(u*5.,5.);return vec4(c.y-c.x,c.z,fbm(u*9.,9.,4),1.);}');
const glove=phys({roughness:.62,metalness:0,sheen:.8,sheenRoughness:.4,sheenColor:new T.Color(.45,.28,.24)},{u:{tN:{value:weave},tA:{value:tW}},vh:'attribute vec3 rest;varying vec3 vO,vON,vV;varying float vB;'+AO.vh,vp:'vAO=ao;vO=rest;vON=normal;vV=objectNormal;',fh:TRI.replace('uniform vec2 tS;','')+AO.fh+'varying vec3 vV;float line_;',f:[AO.f[0],
 ['#include <map_fragment>',`vec3 w_=tw();vec3 n0=normalize(vON);vec4 cw=tri(tA,vO*4.6+.13,w_);float back=smoothstep(-.25,.2,n0.z)*smoothstep(-.02,.012,vO.y),cuff=smoothstep(.004,.0,abs(vO.y+.022)-.006);line_=smoothstep(.1,.055,cw.x)*back;
  vec3 red=vec3(.36,.012,.012)*(.75+.5*cw.z),dk=vec3(.022,.024,.032);vec3 c=mix(dk,red,back);c=mix(c,vec3(.012),line_);float arm_=smoothstep(-.03,-.05,vO.y);c=mix(c,mix(red,dk,smoothstep(.012,.02,abs(vO.x))),arm_);c=mix(c,vec3(.03),cuff);diffuseColor.rgb=c*mix(.35,1.,vAO);`],
 ['#include <roughnessmap_fragment>','float roughnessFactor=mix(.58,.3,line_);'],
 ['#include <normal_fragment_maps>','vec3 t_=triN(tN,vO*9.,w_,vec3(0.),1.);normal=normalize(normal+normalMatrix_(t_)*.22);']]});
// the weave is given in the hand's own directions, close enough to the picture's for so fine a pattern
{const f=glove.onBeforeCompile;glove.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('normalMatrix_(t_)','t_')}}
const H_=[K.hand(glove,true,.0014),K.hand(glove,false,.0014)];H_.forEach(h=>scene.add(h.root));
const webM=phys({color:0xf4f4f0,roughness:.35,transmission:0,sheen:1,envMapIntensity:1.3,emissive:0x8a8f96,emissiveIntensity:.25}),lines=[0,1].map(()=>[K.rope(56,6,webM),K.rope(40,4,webM)]);lines.flat().forEach(r=>scene.add(r.mesh));
// where it sticks: threads that spread over the stone
const splat=[0,1].map(()=>{const P=[],I=[],q=(a,b,w)=>{const d=V.norm(V.sub(b,a)),x=[-d[1]*w,d[0]*w,0],o=P.length/3;for(const p of[V.add(a,x),V.sub(a,x),V.sub(b,x),V.add(b,x)])P.push(...p);I.push(o,o+1,o+2,o,o+2,o+3)};for(let i=0;i<13;i++){const a=i/13*TAU+Math.sin(i*7)*.2,l=.75+.5*Math.abs(Math.sin(i*3.7));q([0,0,.12],[Math.cos(a)*l,Math.sin(a)*l,-.12],.022);if(i%2)for(const f of[.35,.62]){const b=(i+1)/13*TAU;q([Math.cos(a)*l*f,Math.sin(a)*l*f,.04],[Math.cos(b)*l*f,Math.sin(b)*l*f,.04],.014)}}const m=new T.Mesh(A.geo(P,null,I),new T.MeshBasicMaterial({color:0xeeeeea,side:T.DoubleSide}));scene.add(m);return m});
const mark=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:new T.Color(2.6,1.5,.7),transparent:true,opacity:.85,depthTest:false}));mark.renderOrder=9;scene.add(mark);
const D=K.dust(2600);scene.add(D.mesh);const SEED=PLAY.SEED;
U.uSun.value.copy(SUN);let grip=[0,0],q4=[new T.Quaternion(),new T.Quaternion()],pos=[null,null];const M=new T.Matrix4(),X=V3(),Y=V3(),Z=V3(),a_=x=>V3(...x);
function step(g,dt){const s=g.tag,sp=V.len(s.v);A.look(cam,C);U.uSun.value.copy(SUN);U.uFog.value.set(.00105,.016,-6,.6);U.uFogC.value.set(.3,.45,.7);U.uFogS.value.set(1.1,.8,.5);
 const f=[Math.sin(C.yaw),0,-Math.cos(C.yaw)],c=V.add(s.p,f,52),t=190/2048;sun.target.position.set(...c.map(v=>Math.round(v/t/8)*t*8));sun.position.copy(sun.target.position).addScaledVector(SUN,210);
 const L=g.rocks();let n=0;for(const q of L){const m=boulder(n++),d=Math.hypot(q.x-s.p[0],q.y-s.p[1],q.z-s.p[2])-q.r;m.visible=true;m.geometry=d<75?HI[q.v]:LO[q.v];m.p.geometry=PI[q.v];m.position.set(q.x,q.y,q.z);m.scale.setScalar(q.r);m.castShadow=m.p.castShadow=d<150}for(;n<pool.length;n++)pool[n].visible=false;
 let i=0;for(const c of g.rings())if(i<6){const r=rings[i++];r.visible=true;r.position.set(c.x,c.y,c.z);r.rotation.z=s.t*.3}for(;i<6;i++)rings[i].visible=false;ringM.emissiveIntensity=6+1.5*Math.sin(s.t*3);
 // hands: low and ready, reaching along the line while it pulls
 const hd=g.hd();for(const i of[0,1]){const h=H_[i],l=s.lines[i],q=i?1:-1,cm=hd?.[i],fly=l&&l.t<.16;let w,to,up;
  const eye=[C.x,C.y,C.z],R=(x,y)=>PLAY.ray(W/2+x*H,y*H),right=[Math.cos(C.yaw),0,Math.sin(C.yaw)],bob=Math.sin(s.t*2.1+i*2)*.006;
  if(cm&&!cm.miss){w=V.add(eye,PLAY.ray(cm.x,Math.min(H*1.02,cm.y+H*.16)),.52);to=l?V.norm(V.sub(l.a,w)):R(0,.3);up=[0,1,0]}
  else if(l){const d=V.norm(V.sub(l.a,eye)),b=R(q*.27,.78);w=V.add(eye,V.norm(V.add(b,d,.38)),.47-.03*lim(l.t*4,0,1));to=V.norm(V.sub(l.a,w));up=[0,1,0]}
  else{w=V.add(V.add(eye,R(q*.4,.93+bob),.5),[0,0,0]);to=V.norm(V.add(R(q*.1,.32),right,-q*.12));up=[0,1,0]}
  if(cm&&hd.length)void 0;pos[i]=pos[i]?V.mix(pos[i],V.sub(w,eye),1-Math.exp(-dt*(l?22:11))):V.sub(w,eye);w=V.add(eye,pos[i]);
  // the palm looks up while it shoots and turns to the line once it holds
  Y.set(...to);const palmTo=fly?up:l?V.add(V.mul(right,-q),up,.15):V.add(V.mul(right,-q*.55),[0,-1,0],.8);Z.set(...palmTo).multiplyScalar(-1);Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);M.makeBasis(X,Y,Z);const Q=new T.Quaternion().setFromRotationMatrix(M);q4[i].slerp(Q,1-Math.exp(-dt*(fly?30:13))||1);h.root.position.set(...w);h.root.quaternion.copy(q4[i]);
  const P=cm&&!cm.miss&&K.poseOf(cm.j);h.pose(fly?'web':l?'hold':P||'open',dt,fly?40:17);h.wrist(l&&!fly?-.12:-.25+.06*Math.sin(s.t*1.7+i),0,0);
  const [r1,r2]=lines[i],on=!!l;r1.mesh.visible=r2.mesh.visible=on;splat[i].visible=on&&l.t>.08;if(l){h.root.updateMatrixWorld(true);const o=V3(q*0,fly?-.01:.1,fly?-.032:-.03).applyMatrix4(h.root.matrixWorld),a=[o.x,o.y,o.z],k=lim(l.t/.09,0,1),d=V.sub(l.a,a),far=V.len(d),S=V.norm(V.cross(d,[0,1,0])),am=Math.max(0,.3-l.t)*3,th=.0035+far*.00042;
   const at=(w_,ph)=>f=>{const e=f**1.5*k;return V.add(V.add(V.add(a,d,e),S,Math.sin(e*40+s.t*50+ph)*am*e*(1-e)*4+Math.sin(e*far*.8+ph)*w_),[0,1,0],Math.cos(e*far*.8+ph)*w_)},ra=f=>.0032+(th-.0032)*Math.min(1,f**1.5*3);r1.set(at(0,0),ra);r2.set(at(.004,1.6),f=>ra(f)*.55);
   const e=splat[i];e.position.set(...l.a);const n_=V.norm(V.sub(s.p,l.a));e.position.addScaledVector(V3(...n_),.35);e.lookAt(a_(V.add(l.a,n_,5)));e.scale.setScalar(1.15*lim((l.t-.08)*9,.2,1))}}
 const am=s.aimed;mark.visible=!!am&&!s.lines.every(Boolean);if(am){mark.position.set(...am.p);mark.quaternion.copy(cam.quaternion);mark.scale.setScalar(V.len(V.sub(am.p,[C.x,C.y,C.z]))*.016)}
 // specks in the air, and grit from hard landings
 D.clear();const n_=Math.min(5,1+sp/13|0);for(let i=0;i<420;i++){const w=(v,c,S)=>c+((v-c)%S+S*1.5)%S-S/2,x=w(SEED[i]*70,C.x,70),y=w(SEED[(i*3+9)%4096]*70,C.y,70),z=w(SEED[(i*7+5)%4096]*70,C.z,70);for(let j=0;j<n_;j++)D.put(x-s.v[0]*.004*j,y-s.v[1]*.004*j,z-s.v[2]*.004*j,.022,1.5,1.35,1.1,(.5-j*.09))}
 PLAY.eachBit((b,k)=>D.put(b.p[0],b.p[1],b.p[2],b.s*1.7,b.c[0]*(b.c===COL.hot?3:.8),b.c[1]*(b.c===COL.hot?1.4:.7),b.c[2]*(b.c===COL.hot?.5:.6),k));D.done(REAL.API.r.domElement.height*C.f/H/1);
 const low=lim((-s.p[1]-30)/45,0,1);U.uFog.value.x+=low*.02;sky.dome.material.uniforms.haze.value=low*.7;
 return{t:s.t,ao:.85,rad:1.1,bloom:.045,ex:.74,rays:.26,ray:[1.3,.85,.45],rush:lim((sp-26)/40,0,1)*.55,vig:.4,con:1.42,sat:1.38,low:[.93,.98,1.07],high:[1.05,1,.95]}}
return{scene,cam,step}};
