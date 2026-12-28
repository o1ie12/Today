/* The workshop: draw in dots, lift the drawing into 3D, take it apart, throw it away, save it for a 3D printer.
   A part is an outline and what was done to it: flat, lifted (pulled towards you) or round (spun about its middle).
   Lifted and round parts are solid: they fall, rest on each other, and slide off if their weight is not held up.
   One unit is one millimetre. x goes right, y goes down, z comes towards you. */
const WS=(()=>{
const S={sel:-1,tool:'draw',fall:true,mirror:false,auto:false,snap:true,v:0},cam={y:0,p:0,z:1,e:0,px:0,py:0},to={y:0,p:0,z:1,e:0,px:0,py:0},fx={at:0,kind:'',go:0,scan:-9999,top:0,low:0};
let pen=null,grab=null,bits=[],out=[],note='';
const PI=Math.PI,TAU=PI*2,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const un=(q,a,b)=>{let k=Math.cos(b),e=Math.sin(b);const y=q[1]*k+q[2]*e,z=q[2]*k-q[1]*e;k=Math.cos(a);e=Math.sin(a);return[q[0]*k-z*e,y,z*k+q[0]*e]};
const book=()=>{st.builds??=[];if(!st.builds.length)st.builds.push({name:'First build',parts:[]});st.bi=lim(st.bi||0,0,st.builds.length-1);return st.builds[st.bi]},parts=()=>book().parts;
const ctr=()=>({x:W/2+cam.px,y:H*.46+cam.py}),Z=()=>cam.z*lim(Math.min(W/1240,H/780),.45,1)*(1+cam.e*(pullback-1));let pullback=1;
const see=(w,ex=[0,0,0])=>{const q=turn3([w[0]+ex[0]*cam.e,w[1]+ex[1]*cam.e,w[2]+ex[2]*cam.e],cam.y,cam.p).map(v=>v*Z()),f=1100/(1100-Math.min(q[2],760)),c=ctr();return[c.x+q[0]*f,c.y+q[1]*f,q[2]]};
const flatXY=(x,y)=>{const c=ctr();return[(x-c.x)/Z(),(y-c.y)/Z()]};

/* ---------- outlines ---------- */
const area=P=>P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2;
const inside=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const along=(P,n,shut)=>{const L=shut?[...P,P[0]]:P,d=[0];for(let i=1;i<L.length;i++)d.push(d[i-1]+dist(L[i-1],L[i]));const all=d.at(-1)||1,o=[];let k=1;for(let i=0;i<n;i++){const s=all*i/(shut?n:Math.max(1,n-1));while(k<L.length-1&&d[k]<s)k++;const f=(s-d[k-1])/((d[k]-d[k-1])||1);o.push([L[k-1][0]+(L[k][0]-L[k-1][0])*f,L[k-1][1]+(L[k][1]-L[k-1][1])*f])}return o};
const long=(P,shut)=>P.reduce((a,p,i)=>a+(i?dist(P[i-1],p):0),0)+(shut?dist(P[0],P.at(-1)):0);
const cutR=P=>{const o=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],A=a[0]>=0,B=b[0]>=0;if(A)o.push(a);if(A!==B){const f=a[0]/(a[0]-b[0]);o.push([0,a[1]+(b[1]-a[1])*f])}});return o};
const rdp=(P,e)=>{if(P.length<3)return P;const [a,b]=[P[0],P.at(-1)],l=dist(a,b)||1e-6;let m=0,k=0;for(let i=1;i<P.length-1;i++){const d=l<1e-3?dist(P[i],a):Math.abs((b[0]-a[0])*(a[1]-P[i][1])-(a[0]-P[i][0])*(b[1]-a[1]))/l;if(d>m){m=d;k=i}}return m>e?[...rdp(P.slice(0,k+1),e).slice(0,-1),...rdp(P.slice(k),e)]:[a,b]};
const soft=(P,shut)=>{let q=P;for(let r=0;r<2;r++)q=q.map((p,i)=>{if(!shut&&(!i||i===q.length-1))return p;const a=q[(i-1+q.length)%q.length],b=q[(i+1)%q.length];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});return q};
const oval=(a,b,n=48)=>Array.from({length:n},(_,i)=>[a*Math.cos(i/n*TAU),b*Math.sin(i/n*TAU)]),rect=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
const box=P=>{const x=P.map(p=>p[0]),y=P.map(p=>p[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]};
// a rough drawing becomes the clean shape it was meant to be
function clean(D){const all=long(D),R=along(D,72,false),shut=dist(R[0],R.at(-1))<Math.max(22,all*.16),[a,b,c,d]=box(R),w=c-a,h=d-b,mx=(a+c)/2,my=(b+d)/2,diag=Math.hypot(w,h),C=q=>q.map(p=>[p[0]-mx,p[1]-my]),mid=[mx,my];
 if(!shut){if(S.snap&&dist(R[0],R.at(-1))/all>.955){let [p,q]=C([R[0],R.at(-1)]);const n=Math.atan2(q[1]-p[1],q[0]-p[0]),r=Math.round(n/(PI/4))*PI/4;if(Math.abs(n-r)<.11){const l=dist(p,q)/2;p=[-Math.cos(r)*l,-Math.sin(r)*l];q=[-p[0],-p[1]]}return{k:'Line',P:[p,q],c:0,mid}}return{k:'Stroke',P:soft(C(R)),c:0,mid}}
 const Q=C(R);if(!S.snap)return{k:'Sketch',P:soft(Q,true),c:1,mid};
 const rr=Q.map(p=>Math.hypot(p[0]/(w/2||1),p[1]/(h/2||1))),m=rr.reduce((a,b)=>a+b)/rr.length,dev=Math.sqrt(rr.reduce((a,v)=>a+(v-m)**2,0)/rr.length);
 if(dev<.085){const even=w/h>.8&&w/h<1.25,r=(w+h)/4;return{k:even?'Circle':'Oval',P:even?oval(r,r):oval(w/2,h/2),c:1,mid}}
 let far=0;Q.forEach((p,i)=>{if(Math.hypot(...p)>Math.hypot(...Q[far]))far=i});const L=[...Q.slice(far),...Q.slice(0,far)],k=L.reduce((b,p,i)=>dist(p,L[0])>dist(L[b],L[0])?i:b,0),e=diag*.075;let K=[...rdp(L.slice(0,k+1),e).slice(0,-1),...rdp([...L.slice(k),L[0]],e).slice(0,-1)];
 K=K.filter((p,i)=>dist(p,K[(i+1)%K.length])>diag*.12);
 if(K.length===3)return{k:'Triangle',P:K,c:1,mid};
 if(K.length===4&&rect(w/2,h/2).every(q=>K.some(p=>dist(p,q)<diag*.2)))return{k:'Square',P:Math.abs(w/h-1)<.12?rect((w+h)/4,(w+h)/4):rect(w/2,h/2),c:1,mid};
 if(K.length>3&&K.length<8){const near=Q.reduce((s,p)=>s+Math.min(...K.map((a,i)=>{const b=K[(i+1)%K.length],l=dist(a,b)**2||1,f=lim(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l,0,1);return dist(p,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])})),0)/Q.length;if(near<diag*.022)return{k:'Shape',P:K,c:1,mid}}
 return{k:'Sketch',P:soft(Q,true),c:1,mid}}

/* ---------- from an outline to dots ---------- */
const nameOf=p=>p.nm&&p.m!=='flat'?p.nm:p.m==='round'?({Circle:p.ax?'Ring':'Ball',Oval:'Egg',Square:'Tube',Triangle:'Cone'}[p.k]||'Turned shape'):p.m==='lift'?({Circle:'Tube',Oval:'Tube',Square:'Box',Triangle:'Prism',Text:p.t}[p.k]||'Lifted shape'):p.k==='Text'?p.t:p.k;
const prof=p=>{const P=p.P.map(q=>[q[0]-(p.ax||0),q[1]]);if(p.c)return p.hole?cutR(P.map(q=>[q[0]-p.hole,q[1]])).map(q=>[q[0]+p.hole,q[1]]):cutR(P);const x=P[0][0];return P.map(q=>[Math.abs(q[0]-x),q[1]])};
// how far out the side is at this angle, for turned shapes with flat sides (a pyramid has four)
const facet=(p,u)=>{if(!p.n)return 1;const a=TAU/p.n;return Math.cos(a/2)/Math.cos(((u%a)+a)%a-a/2)};
function dots(p){const o=[],P=p.P,n=lim(Math.round(long(P,p.c)*p.s/2.6),50,620),h=(p.h||0)/2;
 if(p.k==='Text'){for(const z of p.m==='lift'?[-h,0,h]:[0])for(const q of P)o.push([q[0],q[1],z,z===h||!h?1:.5]);return o}
 if(p.m==='round'){const R=prof(p),shut=p.c,E=[];let all=0;for(let i=0;i<R.length-(shut?0:1);i++){const a=R[i],b=R[(i+1)%R.length];if(a[0]<.5&&b[0]<.5)continue;const w=dist(a,b)*(a[0]+b[0])/2;if(w<=0)continue;E.push([a,b,all,w]);all+=w}
  const m=lim(Math.round(all*TAU*p.s*p.s/42),420,1500);let k=0;for(let i=0;i<m&&E.length;i++){const s=all*(i+.5)/m;while(k<E.length-1&&E[k][2]+E[k][3]<s)k++;const [a,b,s0,w]=E[k],f=(s-s0)/w,u=i*2.39996,r=(a[0]+(b[0]-a[0])*f)*facet(p,u);o.push([r*Math.cos(u),a[1]+(b[1]-a[1])*f,r*Math.sin(u),.72])}
  if(R.length<10)for(const q of R)if(q[0]>2){const c=lim(Math.round(q[0]*p.s),36,150);for(let i=0;i<c;i++){const u=i/c*TAU,r=q[0]*facet(p,u);o.push([r*Math.cos(u),q[1],r*Math.sin(u),1])}}
  if(p.n)for(let k=0;k<p.n;k++)for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1];if(Math.max(a[0],b[0])<2)continue;const c=Math.max(4,Math.round(dist(a,b)*p.s/3)),u=k*TAU/p.n;for(let j=0;j<=c;j++){const x=a[0]+(b[0]-a[0])*j/c;o.push([x*Math.cos(u),a[1]+(b[1]-a[1])*j/c,x*Math.sin(u),1])}}return o}
 const L=along(P,n,p.c),lift=p.m==='lift';for(const z of lift?[h,-h]:[0])for(const q of L)o.push([q[0],q[1],z,1]);
 if(lift){const v=Math.max(3,Math.round(h*2*p.s/9)),each=Math.max(2,Math.round(n/70));for(let i=0;i<n;i+=each)for(let j=1;j<v;j++)o.push([L[i][0],L[i][1],-h+2*h*j/v,.62]);if(p.k==='Square'||p.k==='Triangle'||p.k==='Shape')for(const q of P)for(let j=0;j<v*2;j++)o.push([q[0],q[1],-h+h*j/v,1])}
 if(p.c&&p.hole)for(const z of lift?[h,-h]:[0])for(const q of oval(p.hole,p.hole,Math.max(28,Math.round(p.hole*p.s*1.8))))o.push([q[0],q[1],z,1]);
 if(p.c){const [a,b,c,d]=box(P),g=Math.max(7/p.s,Math.sqrt(Math.abs(area(P))/240));for(const z of lift?[h,-h]:[0])for(let y=b+g/2;y<d;y+=g)for(let x=a+g/2;x<c;x+=g)if(inside(P,x,y)&&!(p.hole&&Math.hypot(x,y)<p.hole))o.push([x,y,z,.34])}
 return o}
const place3=(p,q)=>{const w=un([q[0]*p.s,q[1]*p.s,q[2]*p.s],p.r[0],p.r[1]);return[w[0]+p.o[0],w[1]+p.o[1],w[2]+p.o[2]]};
// taken apart like a drawing in a manual: every layer lifts off the one below, rings slide off what is inside them, and whatever sits around the middle moves outward
function layers(L){const Q=L.map((p,i)=>{const k=skin(p);return{i,p,b:p.o[1]+k.B[1],h:k.B[1]-k.A[1],w:Math.max(k.B[0]-k.A[0],k.B[2]-k.A[2])}}).sort((a,b)=>b.b-a.b),mx=Q.reduce((a,q)=>[a[0]+q.p.o[0]/Q.length,a[1]+q.p.o[2]/Q.length],[0,0]);let G=[];
 for(const q of Q){const g=G.at(-1);g&&Math.abs(g[0].b-q.b)<4?g.push(q):G.push([q])}
 const F=[];for(const g of G){const mid=q=>Math.hypot(q.p.o[0]-mx[0],q.p.o[2]-mx[1])<Math.max(8,q.w*.12),c=g.filter(mid).sort((a,b)=>b.w-a.w),o=g.filter(q=>!mid(q));if(o.length&&c.length>1)F.push([c[0]],o,...c.slice(1).map(q=>[q]));else F.push(...c.map(q=>[q]),...(o.length?[o]:[]))}
 const E=[];let up=0;const at=F.map(g=>{const y=up;up+=Math.max(...g.map(q=>q.h))*.55+34;return y}),base=Math.max(...Q.map(q=>q.b)),top=Math.min(...Q.map(q=>q.b-q.h)),shift=(at.at(-1)-(base+top))/2;let ext=60;
 F.forEach((g,n)=>g.forEach(q=>{const e=E[q.i]=[(q.p.o[0]-mx[0])*.6,shift-at[n],(q.p.o[2]-mx[1])*.6];ext=Math.max(ext,Math.abs(q.p.o[1]+e[1])+q.h/2,Math.abs(q.p.o[0]+e[0])*.7+q.w/2)}));pullback=Math.min(1,300/(ext*to.z));return E}
function model(){const L=parts(),o=[],n=L.length,mid=[0,1,2].map(k=>L.reduce((a,p)=>a+p.o[k],0)/Math.max(1,n));bits=[];out=[];const flat_=(p,i)=>[(p.o[0]-mid[0])*.9,(p.o[1]-mid[1])*.9+(i-(n-1)/2)*34,(p.o[2]-mid[2])*.9];pullback=1;const EX=n>1?L.every(isSolid)?layers(L):L.map(flat_):[[0,0,0]];
 // the board: a sheet of faint dots, so you can tell which way it is turned
 if(S.fall&&L.some(isSolid))for(let z=-9;z<=9;z++)for(let x=-12;x<=12;x++)o.push([x*46,FL,1.7,.26,-1,0,4,z*46,0,0,0,1]);
 else for(let y=-6;y<=6;y++)for(let x=-11;x<=11;x++)o.push([x*46,y*46,1.7,.2,-1,0,4,0,0,0,0,1]);
 if(S.mirror)for(let y=-70;y<=70;y++)o.push([0,y*4,1.5,.5,-1,0,4,0,0,0,0,1]);
 const G=L.map(dots),all=G.reduce((a,g)=>a+g.length,0),keep_=Math.min(1,10600/Math.max(1,all));
 L.forEach((p,i)=>{const at=[],now=seen(p).o,df=now.map((v,k)=>v-p.o[k]);out.push(EX[i]);G[i].forEach((q,j)=>{if(keep_<1&&(j*.618034)%1>keep_)return;const w=place3(p,q);let e;
   if(n>1)e=[...EX[i]];else{const a=Math.floor((Math.atan2(w[2]-p.o[2],w[0]-p.o[0])+PI)/TAU*5.999),c=(a+.5)/6*TAU-PI;e=[Math.cos(c)*62,Math.sign(w[1]-p.o[1])*48,Math.sin(c)*62]}for(let k=0;k<3;k++)w[k]+=df[k];
   o.push([w[0],w[1],Math.max(1.5,q[3]>.9?2.2:1.8),p.v===2?2:Math.min(1,q[3]*(p.v||1)),i,0,4,w[2],...e,1]);if(j%4===0)at.push([w,e])});bits.push(at)});return o}
const hit=(x,y)=>{if(cam.e<.05){const h=shoot(x,y);if(h.k>=0)return h.k}let b=20,k=-1;bits.forEach((g,i)=>{for(const [w,e] of g){const q=see(w,e),d=Math.hypot(q[0]-x,q[1]-y);if(d<b-(k===i?0:.01)){b=d;k=i}}});return k};

/* ---------- numbers and the file for the printer ---------- */
// wide, tall, deep. a part that lies down has its thickness upwards
const lies=p=>Math.abs(Math.sin(p.r[1]))>.7,dims=p=>{const [a,b,c,d]=box(p.P);if(p.m==='round'){const R=prof(p),r=Math.max(...R.map(q=>q[0])),[,y0,,y1]=box(R),w=r*2*p.s*(p.n===4?Math.SQRT1_2:1);return lies(p)?[w,w,(y1-y0)*p.s]:[w,(y1-y0)*p.s,w]}const D=[(c-a)*p.s,(d-b)*p.s,p.m==='lift'?p.h*p.s:0];return lies(p)?[D[0],D[2],D[1]]:D};
const mm=p=>dims(p).filter(v=>v>=.5).map(v=>Math.round(v)).join(' × ')+' mm';
function ears(P){const I=P.map((_,i)=>i),o=[],s=Math.sign(area(P))||1,x=(a,b,c)=>((P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1]))*s;let guard=0;
 while(I.length>3&&guard++<5000){let ok=false;for(let i=0;i<I.length;i++){const a=I[(i-1+I.length)%I.length],b=I[i],c=I[(i+1)%I.length];if(x(a,b,c)<=1e-9)continue;if(I.some(k=>k!==a&&k!==b&&k!==c&&![a,b,c].some(q=>P[q][0]===P[k][0]&&P[q][1]===P[k][1])&&x(a,b,k)>=0&&x(b,c,k)>=0&&x(c,a,k)>=0))continue;o.push([a,b,c]);I.splice(i,1);ok=true;break}if(!ok)I.splice(0,1)}if(I.length===3)o.push([...I]);return o}
function mesh(p){const t=[];if(p.k==='Text')return t;let P=p.P,shut=p.c;
 if(p.m==='round'){const R=shut?prof(p):prof(p).concat([[0,prof(p).at(-1)[1]],[0,prof(p)[0][1]]]),n=p.n||48,at=(q,i)=>[q[0]*Math.cos(i/n*TAU),q[1],q[0]*Math.sin(i/n*TAU)];
  for(let e=0;e<R.length;e++){const a=R[e],b=R[(e+1)%R.length];if(a[0]<1e-6&&b[0]<1e-6||dist(a,b)<1e-9)continue;for(let i=0;i<n;i++){const j=(i+1)%n;if(a[0]>1e-6)t.push([at(a,i),at(b,i),at(a,j)]);if(b[0]>1e-6)t.push([at(b,i),at(b,j),at(a,j)])}}}
 else{if(!shut){const w=2/p.s,A=[],B=[];P.forEach((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=dist(a,b)||1,nx=-(b[1]-a[1])/l*w,ny=(b[0]-a[0])/l*w;A.push([q[0]+nx,q[1]+ny]);B.unshift([q[0]-nx,q[1]-ny])});P=[...A,...B]}
  const h=(p.m==='lift'?p.h:(shut?2:4)/p.s)/2;let F_=P;if(p.hole&&shut){const s=Math.sign(area(P))||1,I=oval(p.hole,p.hole,32);if(s>0)I.reverse();let a=0,b=0,m=1e9;P.forEach((q,i)=>I.forEach((w,j)=>{const d=dist(q,w);if(d<m){m=d;a=i;b=j}}));F_=[...P.slice(0,a+1),...I.slice(b),...I.slice(0,b+1),...P.slice(a)];I.forEach((q,i)=>{const w=I[(i+1)%I.length];t.push([[...q,h],[...q,-h],[...w,h]],[[...w,h],[...q,-h],[...w,-h]])})}
  for(const [a,b,c] of ears(F_).map(f=>f.map(i=>F_[i]))){const P=[a,b,c],[x,y,z]=[0,1,2];t.push([[...P[x],h],[...P[y],h],[...P[z],h]]);t.push([[...P[x],-h],[...P[z],-h],[...P[y],-h]])}
  P.forEach((a,i)=>{const b=P[(i+1)%P.length];t.push([[...a,h],[...a,-h],[...b,h]],[[...b,h],[...a,-h],[...b,-h]])})}
 const out=t.map(f=>f.map(q=>{const w=place3(p,q);return[w[0],-w[2],-w[1]]})),vol=volume(out);if(vol<0)out.forEach(f=>f.reverse());return out}
const volume=t=>t.reduce((s,[a,b,c])=>s+(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6,0);
function stl(){const f=v=>v.toFixed(3),low=Math.min(...parts().flatMap(p=>mesh(p).flat().map(q=>q[2])));let o='solid today\n';for(const p of parts())for(const [a,b,c] of mesh(p)){const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;o+=`facet normal ${n.map(x=>f(x/l)).join(' ')}\nouter loop\n${[a,b,c].map(q=>`vertex ${f(q[0])} ${f(q[1])} ${f(q[2]-low)}\n`).join('')}endloop\nendfacet\n`}return o+'endsolid today\n'}

/* ---------- solid parts: weight, resting, balance ---------- */
const FL=130,isSolid=p=>p.m!=='flat'&&p.k!=='Text',skins=new WeakMap(),where=new WeakMap();
// where a part is drawn right now. it follows where the part belongs: up smoothly, down with weight
const seen=p=>{let q=where.get(p);if(!q)where.set(p,q={o:[...p.o],v:0,at:t});return q};
// its surface, and for every small square of floor under it, how high its top and its underside are
function skin(p){const key=[p.m,p.s,p.h,p.ax,p.hole,p.n,p.r,p.P.length].join(),old=skins.get(p);if(old&&old.key===key&&old.P===p.P)return old;
 const T=mesh({...p,o:[0,0,0]}).map(f=>f.map(q=>[q[0],-q[2],-q[1]])),A=[1e9,1e9,1e9],B=[-1e9,-1e9,-1e9];for(const f of T)for(const q of f)for(let i=0;i<3;i++){A[i]=Math.min(A[i],q[i]);B[i]=Math.max(B[i],q[i])}
 const g=lim(Math.min(B[0]-A[0],B[2]-A[2])/22,.6,9),nx=Math.max(1,Math.min(220,Math.ceil((B[0]-A[0])/g-1e-6))),nz=Math.max(1,Math.min(220,Math.ceil((B[2]-A[2])/g-1e-6))),top=new Float32Array(nx*nz).fill(1e9),bot=new Float32Array(nx*nz).fill(-1e9);
 for(const [a,b,c] of T){const D=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(D)<1e-9)continue;const i0=Math.max(0,Math.floor((Math.min(a[0],b[0],c[0])-A[0])/g-.5)),i1=Math.min(nx-1,Math.ceil((Math.max(a[0],b[0],c[0])-A[0])/g)),j0=Math.max(0,Math.floor((Math.min(a[2],b[2],c[2])-A[2])/g-.5)),j1=Math.min(nz-1,Math.ceil((Math.max(a[2],b[2],c[2])-A[2])/g));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=A[0]+(i+.5)*g,z=A[2]+(j+.5)*g,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/D,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/D,w=1-u-v;if(u<-1e-6||v<-1e-6||w<-1e-6)continue;const y=u*a[1]+v*b[1]+w*c[1],k=j*nx+i;if(y<top[k])top[k]=y;if(y>bot[k])bot[k]=y}}
 let m=0,cx=0,cz=0;const cells=[];for(let k=0;k<nx*nz;k++)if(top[k]<1e8){const x=A[0]+(k%nx+.5)*g,z=A[2]+((k/nx|0)+.5)*g,w=bot[k]-top[k]+.01;m+=w;cx+=w*x;cz+=w*z;cells.push([x,z,top[k],bot[k]])}
 const o={key,P:p.P,T,A,B,g,nx,nz,top,bot,cells,c:m?[cx/m,cz/m]:[0,0],w:m*g*g,R:Math.max(...A.map(Math.abs),...B.map(Math.abs))*1.8};skins.set(p,o);return o}
const cell=(k,x,z,a)=>{const i=Math.floor((x-k.A[0])/k.g),j=Math.floor((z-k.A[2])/k.g);return i<0||j<0||i>=k.nx||j>=k.nz?null:a[j*k.nx+i]};
const apart=(a,b)=>{const A=skin(a),B=skin(b);return a.o[0]+A.A[0]>=b.o[0]+B.B[0]||a.o[0]+A.B[0]<=b.o[0]+B.A[0]||a.o[2]+A.A[2]>=b.o[2]+B.B[2]||a.o[2]+A.B[2]<=b.o[2]+B.A[2]};
// how far a can go down before it touches b, and the places where it would touch
function gap(a,b,near){if(apart(a,b))return 1e9;const A=skin(a),B=skin(b),dy=b.o[1]-a.o[1];let g=1e9;
 for(const [x,z,,u] of A.cells){const y=cell(B,x+a.o[0]-b.o[0],z+a.o[2]-b.o[2],B.top);if(y!==null&&y<1e8){const d=dy+y-u;if(d<g)g=d;if(near&&d<3)near.push([x+a.o[0],z+a.o[2]])}}
 for(const [x,z,y] of B.cells){const u=cell(A,x+b.o[0]-a.o[0],z+b.o[2]-a.o[2],A.bot);if(u!==null&&u>-1e8){const d=dy+y-u;if(d<g)g=d;if(near&&d<3)near.push([x+b.o[0],z+b.o[2]])}}return g}
const team=p=>p.g?parts().filter(q=>q.g===p.g&&isSolid(q)===isSolid(p)):[p],low=U=>Math.max(...U.map(p=>p.o[1]+skin(p).B[1]));
const drop3=(U,R)=>{let g=FL-low(U);for(const a of U)for(const b of R)g=Math.min(g,gap(a,b));for(const a of U)a.o[1]+=g};
// null when the weight is held up, otherwise the way it would go
function lean(U,R,load=U){const C=[];for(const a of U){const k=skin(a);if(low([a])>FL-1)for(const c of k.cells)if(c[3]>k.B[1]-3)C.push([c[0]+a.o[0],c[1]+a.o[2]]);for(const b of R)gap(a,b,C)}let m=0,x=0,z=0;for(const p of load){const k=skin(p);m+=k.w;x+=k.w*(k.c[0]+p.o[0]);z+=k.w*(k.c[1]+p.o[2])}x/=m||1;z/=m||1;if(!C.length)return null;
 let bad=null,most=4;for(let i=0;i<24;i++){const u=Math.cos(i/24*TAU),v=Math.sin(i/24*TAU);let e=-1e9;for(const q of C)e=Math.max(e,q[0]*u+q[1]*v);const d=x*u+z*v-e;if(d>most){most=d;bad=[u,v]}}return bad}
const units=()=>{const done=new Set(),o=[];for(const p of parts())if(isSolid(p)&&!done.has(p)){const U=team(p);U.forEach(q=>done.add(q));o.push(U)}return o};
// everything finds its place again, lowest first. what was just moved comes last, so it lands on top
function land(last=[]){if(!S.fall)return 0;const L=new Set(last),A=units().map(U=>({U,y:low(U),l:U.some(p=>L.has(p))?1:0})).sort((a,b)=>a.l-b.l||b.y-a.y),R=[];let slid=0;
 for(const {U} of A){drop3(U,R);let d,n=0;while(n++<140&&(d=lean(U,R))){for(const p of U){p.o[0]+=d[0]*7;p.o[2]+=d[1]*7}drop3(U,R)}if(n>1)slid++;R.push(...U)}return slid}
// what is standing on this, and what is standing on that
function riders(U){const o=new Set(U);let more=true;while(more){more=false;for(const V of units())if(!o.has(V[0])&&V.some(a=>[...o].some(b=>Math.abs(gap(a,b))<2.5))){V.forEach(p=>o.add(p));more=true}}return[...o]}
const mid3=U=>{const A=[1e9,1e9],B=[-1e9,-1e9];for(const p of U){const k=skin(p);[0,2].forEach((q,i)=>{A[i]=Math.min(A[i],p.o[q]+k.A[q]);B[i]=Math.max(B[i],p.o[q]+k.B[q])})}return{x:(A[0]+B[0])/2,z:(A[1]+B[1])/2,w:B[0]-A[0],d:B[1]-A[1]}};
const carry=(U,x,z)=>{const m=mid3(U);for(const p of U){p.o[0]+=x-m.x;p.o[2]+=z-m.z}};
// an empty piece of floor, as near the middle as it can be
function room(U,not=U){const m=mid3(U),O=parts().filter(p=>isSolid(p)&&!not.includes(p)).map(p=>mid3([p])),ok=(x,z)=>O.every(o=>Math.abs(o.x-x)>(o.w+m.w)/2+18||Math.abs(o.z-z)>(o.d+m.d)/2+18);if(ok(0,0))return[0,0];for(let r=40;r<900;r+=30)for(const a of[0,PI,PI/2,-PI/2,PI/4,-PI/4,PI*.75,-PI*.75])if(ok(r*Math.cos(a),r*Math.sin(a)*.8))return[r*Math.cos(a),r*Math.sin(a)*.8];return[0,0]}
function fit(){let m=1;for(const p of parts())if(isSolid(p)){const k=skin(p);m=Math.max(m,Math.abs(p.o[0])+k.B[0],Math.abs(p.o[2])+k.B[2],-(p.o[1]+k.A[1])*1.25)}if(m*to.z>330)to.z=lim(330/m,.3,4)}
const grid=()=>S.fall&&cam.p<-.1&&cam.e<.05;
// a straight line from your eye through the pointer: the first part it meets, or the floor
function shoot(x,y,skip){const z=Z(),c=ctr(),E=un([0,0,1100/z],cam.y,cam.p),Q=un([(x-c.x)/z,(y-c.y)/z,0],cam.y,cam.p),l=Math.hypot(...Q.map((v,i)=>v-E[i])),d=Q.map((v,i)=>(v-E[i])/l);let best=1e9,k=-1;
 parts().forEach((p,i)=>{if(!isSolid(p)||skip?.has(p))return;const s=skin(p),O=E.map((v,j)=>v-seen(p).o[j]),b=O[0]*d[0]+O[1]*d[1]+O[2]*d[2];if(O[0]**2+O[1]**2+O[2]**2-b*b>s.R*s.R)return;
  for(const [a,u,v] of s.T){const e1x=u[0]-a[0],e1y=u[1]-a[1],e1z=u[2]-a[2],e2x=v[0]-a[0],e2y=v[1]-a[1],e2z=v[2]-a[2],px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x,D=e1x*px+e1y*py+e1z*pz;if(Math.abs(D)<1e-9)continue;const tx=O[0]-a[0],ty=O[1]-a[1],tz=O[2]-a[2],m=(tx*px+ty*py+tz*pz)/D;if(m<0||m>1)continue;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,n=(d[0]*qx+d[1]*qy+d[2]*qz)/D;if(n<0||m+n>1)continue;const f=(e2x*qx+e2y*qy+e2z*qz)/D;if(f>1&&f<best){best=f;k=i}}});
 if(k<0&&d[1]>.03){const f=(FL-E[1])/d[1];if(f>0)best=f}return{k,at:best<1e9?E.map((v,i)=>v+d[i]*best):null}}
// parts line up by their middles and their sides when they are close
function click(U,x,z,R,near=9){const m=mid3(U),r=[x,z];[['x','w'],['z','d']].forEach(([a,w],i)=>{let b=near/Math.max(.5,Z());const v=r[i];for(const p of R){const o=mid3([p]),far=Math.abs((i?x-o.x:z-o.z))>((i?o.w+m.w:o.d+m.d)/2+40);if(far)continue;for(const q of[o[a],o[a]-o[w]/2+m[w]/2,o[a]+o[w]/2-m[w]/2,o[a]+o[w]/2+m[w]/2,o[a]-o[w]/2-m[w]/2])if(Math.abs(q-v)<b){b=Math.abs(q-v);r[i]=q}}});return r}
/* a hand in the air has no floor under it. so a part held by a hand stays as far away as it was when you took it: up is up, and it never slides into the distance.
   only when the hand rests over another part does it move to that part, so it can be put on top. letting go drops it */
const near=(x,y)=>{const k=hit(x,y);if(k>=0||cam.e>=.05)return k;let b=55,j=-1;parts().forEach((p,i)=>{if(!isSolid(p))return;const q=see(p.o),s=skin(p),d=Math.hypot(q[0]-x,q[1]-y)-Math.max(s.B[0],s.B[1],s.B[2])*Z();if(d<b){b=d;j=i}});return j};
function hold(x,y){const k=near(x,y),p=parts()[k];if(p&&isSolid(p)&&cam.e<.05){take(k,x,y);const m=mid3(grab.U);grab.hand={x:m.x,z:m.z}}else{down(x,y);if(grab&&grab.k<0)grab.slow=.5}}
function carry3(){const g=grab,U=g.U,a=g.hand,z=Z(),c=ctr(),X=g.x+g.d[0],Y=g.y+g.d[1];if(Math.abs(cam.p)>1.05)return follow();const R=parts().filter(p=>isSolid(p)&&!g.set.has(p));let on=null;
 if(S.fall&&Math.hypot(...g.v)<.35){let h=shoot(g.x,g.y,g.set);if(h.k<0)h=shoot(X,Y,g.set);if(h.k>=0){on=mid3([parts()[h.k]]);a.x=on.x;a.z=on.z}}
 const E=un([0,0,1100/z],cam.y,cam.p),Q=un([(X-c.x)/z,(Y-c.y)/z,0],cam.y,cam.p),d=Q.map((v,i)=>v-E[i]),n=un([0,0,1],cam.y,0),f=((a.x-E[0])*n[0]+(a.z-E[2])*n[2])/(d[0]*n[0]+d[2]*n[2]);if(!(f>0))return;
 let x=lim(E[0]+d[0]*f,-760,760),q=lim(E[2]+d[2]*f,-560,560),y=E[1]+d[1]*f;if(S.fall)[x,q]=click(U,x,q,R,on?30:9);const m=mid3(U),y0=low(U);for(const p of g.set){p.o[0]+=x-m.x;p.o[2]+=q-m.z}
 if(S.fall){drop3(U,R);y=Math.min(y,low(U))}const up=y-low(U);for(const p of U)p.o[1]+=up;const dy=low(U)-y0;for(const p of g.set)if(!U.includes(p))p.o[1]+=dy}
function follow(){const g=grab,U=g.U,h=shoot(g.x+g.d[0],g.y+g.d[1],g.set);if(!h.at)return;const R=parts().filter(p=>isSolid(p)&&!g.set.has(p)),[x,z]=click(U,lim(h.at[0],-760,760),lim(h.at[2],-560,560),R),m=mid3(U);for(const p of g.set){p.o[0]+=x-m.x;p.o[2]+=z-m.z}const y=low(U);drop3(U,R);const dy=low(U)-y;for(const p of g.set)if(!U.includes(p))p.o[1]+=dy}
// moves the lights and the faces of parts that are not yet where they belong
function flow(dt){const D=[];let any=false;parts().forEach((p,i)=>{const q=seen(p),d=[0,0,0],held=grab?.set?.has(p);let on=false;for(const k of[0,2,1]){const e=p.o[k]-q.o[k];if(Math.abs(e)<.05&&!(k===1&&Math.abs(q.v)>40)){d[k]=e;continue}on=true;if(k===1&&e>-.01&&!held&&isSolid(p)&&S.fall&&!still){q.v+=2600*dt;d[k]=q.v*dt;if(d[k]>=e){d[k]=e;q.v=q.v>260?-q.v*.2:0}}else{if(k===1&&q.v<0&&!held&&!still){q.v+=2600*dt;d[k]=q.v*dt;continue}if(k===1)q.v=0;d[k]=still?e:e*(1-Math.exp(-dt*(held?26:12)))}}if(d.some(Boolean)){for(let k=0;k<3;k++)q.o[k]+=d[k];D[i]=d}any||=on});
 if(D.length)shift(D);return any}
function shift(D){for(let i=0,n=Math.min(N,F?.n||0);i<n;i++){const j=i*4,d=MM[j+1]===4&&MM[j+2]>=0?D[MM[j+2]]:null;if(d){BB[j]+=d[0];BB[j+1]+=d[1];BB[j+2]+=d[2]}}if(gl&&F){gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,BB)}D.forEach((d,k)=>{for(const g of bits[k]||[])for(let i=0;i<3;i++)g[0][i]+=d[i]})}
let falling=false;

/* ---------- the faces, drawn under the lights so you cannot see through a part ---------- */
let pg_=null,shown=new Map();const unload=()=>{pg_=null;shown=new Map()};
function paint3(){const L=parts();if(!L.some(isSolid)||cam.e>.02&&L.length<2)return;const vao0=gl.getParameter(gl.VERTEX_ARRAY_BINDING),pr0=gl.getParameter(gl.CURRENT_PROGRAM);
 if(!pg_){const sh=(k,x)=>{const s=gl.createShader(k);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
precision highp float;in vec3 q;in vec3 n;uniform vec2 res,ctr;uniform vec4 cam;uniform vec3 off;uniform float up;out float lit;
vec3 turn(vec3 q,vec2 a){float k=cos(a.x),e=sin(a.x);q=vec3(q.x*k+q.z*e,q.y,q.z*k-q.x*e);k=cos(a.y);e=sin(a.y);return vec3(q.x,q.y*k-q.z*e,q.z*k+q.y*e);}
void main(){vec3 w=turn(q+off,cam.xy)*cam.z;w.z=min(w.z,760.);float f=1100./(1100.-w.z);vec2 p=ctr+vec2(w.x,w.y-up)*f;lit=.5+.5*dot(n,normalize(vec3(-.45,-.85,.4)));gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,-(w.z-3.)/3000.,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in float lit;uniform vec3 a,b;uniform float k;out vec4 o;void main(){if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy*.5),vec2(.06711056,.00583715))))>k)discard;o=vec4(mix(a,b,lit),1.);}`));
  gl.linkProgram(pr);const u={};for(const k of['res','ctr','cam','off','up','a','b','k'])u[k]=gl.getUniformLocation(pr,k);pg_={pr,u,q:gl.getAttribLocation(pr,'q'),n:gl.getAttribLocation(pr,'n')}}
 const u=pg_.u,c=ctr(),mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f),lum=a=>a[0]*.3+a[1]*.6+a[2]*.1,dark=lum(COL.low)<.4,lo=dark?COL.low:mix(COL.low,COL.acc,.62),hi=dark?mix(COL.low,COL.acc,.62):COL.low;
 gl.useProgram(pg_.pr);gl.uniform2f(u.res,W,H);gl.uniform2f(u.ctr,c.x,c.y);gl.uniform4f(u.cam,cam.y,cam.p,Z(),cam.e);gl.uniform1f(u.up,fx.go*.82);const live=new Set();
 L.forEach((p,i)=>{if(!isSolid(p))return;const s=skin(p);live.add(s);let m=shown.get(s);if(!m){m={v:gl.createVertexArray(),b:gl.createBuffer(),n:s.T.length*3};gl.bindVertexArray(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bufferData(gl.ARRAY_BUFFER,faces(s.T,p.m==='round'&&!p.n),gl.STATIC_DRAW);for(const [l,o] of [[pg_.q,0],[pg_.n,12]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,o)}shown.set(s,m)}
  const q=seen(p),e=(out[i]||[0,0,0]).map(v=>v*cam.e),k=still?1:lim((t-q.at-.45)/.5,0,1);if(k<=0)return;const tint=p.v===2?COL.hot:S.sel>=0&&(L[S.sel]===p||p.g&&L[S.sel]?.g===p.g)||S.hov&&(S.hov===p||p.g&&S.hov.g===p.g)?COL.acct:null,f=p.v===2?.55:.22;gl.uniform3f(u.off,q.o[0]+e[0],q.o[1]+e[1],q.o[2]+e[2]);gl.uniform1f(u.k,k);gl.uniform3fv(u.a,tint?mix(lo,tint,f):lo);gl.uniform3fv(u.b,tint?mix(hi,tint,f*.7):hi);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)});
 for(const [s,m] of shown)if(!live.has(s)){gl.deleteBuffer(m.b);gl.deleteVertexArray(m.v);shown.delete(s)}gl.bindVertexArray(vao0);gl.useProgram(pr0)}
// round parts get soft shading, but their sharp rims stay sharp
function faces(T,smooth){const o=new Float32Array(T.length*18),n=T.map(([a,b,c])=>{const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let l=Math.hypot(...q)||1;return q.map(x=>-x/l)}),key=q=>q.map(v=>Math.round(v*50)).join(),M=new Map();
 // the mirror from printer space to the board turns every face inside out, so check with the volume
 if(volume(T)>0)n.forEach(q=>q.forEach((v,i)=>q[i]=-v));if(smooth)T.forEach((f,i)=>f.forEach(q=>{const k=key(q);M.has(k)?M.get(k).push(n[i]):M.set(k,[n[i]])}));
 T.forEach((f,i)=>f.forEach((q,j)=>{let a=n[i];if(smooth){a=[0,0,0];for(const b of M.get(key(q)))if(b[0]*n[i][0]+b[1]*n[i][1]+b[2]*n[i][2]>.72)for(let k=0;k<3;k++)a[k]+=b[k];const l=Math.hypot(...a)||1;a=a.map(v=>v/l)}o.set([...q,...a],(i*3+j)*6)}));return o}

/* ---------- changing things ---------- */
const turnTo=(y,p,z=to.z)=>{const k=Math.round((cam.y-y)/TAU)*TAU;to.y=y+k;to.p=p;to.z=z},solid=()=>{if(Math.abs(to.p)<.12&&Math.abs(Math.sin(to.y))<.12)turnTo(-.62,-.42)};
const edit=(fn,msg,last)=>{keep();const n=parts().length;fn(parts());const slid=land(typeof last==='function'?last():last||[]);if(parts().length>n)fit();if(slid&&last)msg+='. It slid off, there was not enough under it';S.v++;S.sel=Math.min(S.sel,parts().length-1);saveState();panel();return msg};
const goal=()=>parts()[S.sel>=0?S.sel:parts().length-1],one=(fn,msg)=>{const p=goal();if(!p)return'Draw something first';let m='';edit(()=>{const y=isSolid(p)?low([p]):null;fn(p);if(y!==null&&isSolid(p))p.o[1]+=y-low([p]);m=typeof msg==='function'?msg(p):msg});return m},
 // a part made from several pieces is changed as one thing
 all=(fn,msg)=>{const p=goal();if(!p)return'Draw something first';const U=team(p);let m='';edit(()=>{fn(U);m=typeof msg==='function'?msg(p):msg});return m},called=p=>p.g?p.g.replace(/ \d+$/,''):nameOf(p);
const put=p=>{parts().push({s:1,m:'flat',h:0,v:1,r:[0,0],o:[0,0,0],...p})};
// every shape, made to a size in millimetres: wide, tall, deep
const LIE=-PI/2,polar=(n,f)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU-PI/2,r=f(i);return[r*Math.cos(a),r*Math.sin(a)]}),HEART=Array.from({length:44},(_,i)=>{const a=i/44*TAU;return[4.6*16*Math.sin(a)**3,-4.6*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]});
const SH={Box:[{k:'Square',P:rect(70,70),m:'lift',h:140},[110,110,110]],Ball:[{k:'Circle',P:oval(80,80),m:'round'},[110,110]],Tube:[{k:'Square',P:rect(45,85),m:'round'},[84,130]],Cone:[{k:'Triangle',P:[[0,-90],[70,80],[-70,80]],m:'round'},[110,130]],Ring:[{k:'Circle',P:oval(20,20,24),ax:-72,m:'round'},[150,34]],
 Pyramid:[{k:'Triangle',P:[[0,-90],[90,80],[-90,80]],m:'round',n:4,r:[PI/4,0]},[140,110]],Wedge:[{k:'Triangle',P:[[-70,45],[70,45],[70,-45]],m:'lift',h:100},[150,80,100]],Plate:[{k:'Square',P:rect(100,6),m:'lift',h:140},[200,12,140]],Pole:[{k:'Square',P:rect(8,100),m:'round'},[18,200]],
 Wheel:[{k:'Circle',P:oval(55,55),m:'lift',h:28,hole:11},[110,110,28]],Gear:[{k:'Shape',P:polar(48,i=>i%4<2?70:56),m:'lift',h:26,hole:14,r:[0,LIE]},[140,26,140]],Star:[{k:'Shape',P:polar(10,i=>i%2?32:78),m:'lift',h:30,r:[0,LIE]},[150,30,150]],Heart:[{k:'Sketch',P:HEART,m:'lift',h:36,r:[0,LIE]},[140,36,130]],Hexagon:[{k:'Shape',P:polar(6,()=>70),m:'lift',h:50,r:[0,LIE]},[121,50,140]],
 Arch:[{k:'Sketch',P:[[-90,60],[-90,-30],...Array.from({length:15},(_,i)=>[-90*Math.cos(i/14*PI),-30-50*Math.sin(i/14*PI)]).slice(1,-1),[90,-30],[90,60],[52,60],...Array.from({length:15},(_,i)=>[52*Math.cos(i/14*PI),-52*Math.sin(i/14*PI)]),[-52,60]],m:'lift',h:70},[190,150,70]],Stairs:[{k:'Shape',P:[[-80,60],[-80,30],[-40,30],[-40,0],[0,0],[0,-30],[40,-30],[40,-60],[80,-60],[80,60]],m:'lift',h:90},[170,120,90]],
 Cup:[{k:'Shape',P:[[0,60],[42,60],[50,-60],[43,-60],[36,51],[0,51]],m:'round'},[100,120]],Pipe:[{k:'Square',P:rect(45,85),m:'round',hole:34},[90,150]]};
const ALIAS={cube:'Box',block:'Box',brick:'Box',sphere:'Ball',globe:'Ball',cylinder:'Tube',donut:'Ring',doughnut:'Ring',torus:'Ring',ramp:'Wedge',slope:'Wedge',slab:'Plate',plank:'Plate',panel:'Plate',rod:'Pole',stick:'Pole',beam:'Pole',tyre:'Wheel',tire:'Wheel',cog:'Gear',hexagons:'Hexagon',steps:'Stairs',staircase:'Stairs',mug:'Cup',bowl:'Cup'};
const ANY=[...Object.keys(SH).map(k=>k.toLowerCase()),...Object.keys(ALIAS)].join('|'),shape=x=>{x=x.toLowerCase();const k=q=>ALIAS[q]||Object.keys(SH).find(n=>n.toLowerCase()===q);return k(x)||k(x.replace(/s$/,''))||k(x.replace(/es$/,''))};
// one direction only: 0 wide, 1 tall, 2 deep. turned shapes stay round, so wide and deep go together
function stretch(p,ax,f){const a=lies(p)&&ax?3-ax:ax;if(p.m==='round'){if(a===1)p.P=p.P.map(q=>[q[0],q[1]*f]);else{p.P=p.P.map(q=>[q[0]*f,q[1]]);if(p.ax)p.ax*=f;if(p.hole)p.hole*=f}}else if(a===2)p.h*=f;else p.P=p.P.map(q=>a?[q[0],q[1]*f]:[q[0]*f,q[1]]);if(p.k==='Circle')p.k='Oval'}
function make(k,w,h,d,more){const [q,def]=SH[k],p={s:1,h:0,v:1,c:1,r:[0,0],o:[0,0,0],...JSON.parse(JSON.stringify(q)),nm:k},D=dims(p),T=[w||def[0],h||def[1],d||def[2]||0];[0,1,2].forEach(i=>{if(T[i]&&!(i===2&&p.m==='round'&&!lies(p))&&Math.abs(T[i]/D[i]-1)>.002)stretch(p,i,T[i]/D[i])});if(q.k==='Circle')p.k='Circle';p.P=p.P.map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]);return Object.assign(p,more)}
// things made of pieces: shape, wide, tall, deep, across, forward. each piece is let down onto the ones before it
const four=(k,w,h,d,x,z)=>[[k,w,h,d,-x,-z],[k,w,h,d,x,-z],[k,w,h,d,-x,z],[k,w,h,d,x,z]];
const THINGS={table:[...four('Box',14,110,14,86,54),['Box',210,14,150,0,0]],chair:[...four('Box',12,70,12,38,38),['Box',96,12,96,0,0],['Box',96,100,12,0,-42]],stool:[...four('Pole',12,90,0,28,28),['Tube',90,14,0,0,0]],
 house:[['Box',160,100,130,0,0],['Prism',190,70,150,0,0]],castle:[['Box',150,80,14,0,-82],['Box',14,80,150,-82,0],['Box',14,80,150,82,0],['Arch',110,80,14,0,82],...four('Tube',48,120,0,82,82),...four('Cone',58,55,0,82,82)],tower:[['Box',100,70,100,0,0],['Box',80,70,80,0,0],['Box',60,70,60,0,0],['Pyramid',60,60,0,0,0]],
 robot:[['Box',30,70,36,-26,0],['Box',30,70,36,26,0],['Box',104,90,56,0,0],['Tube',26,12,0,0,0],['Box',66,52,50,0,0],['Pole',5,24,0,0,0],['Ball',14,14,0,0,0]],rocket:[['Tube',46,24,0,0,0],['Tube',64,170,0,0,0],['Cone',64,80,0,0,0]],
 car:[...four('Wheel',46,46,18,56,38),['Box',180,34,92,0,0],['Box',100,34,80,-6,0]],truck:[...[-72,-10,72].flatMap(x=>[['Wheel',44,44,18,x,-38],['Wheel',44,44,18,x,38]]),['Box',210,14,94,0,0],['Box',130,76,90,-38,0],['Box',56,56,86,70,0]],
 bridge:[['Box',40,90,70,-110,0],['Box',40,90,70,110,0],['Box',300,16,80,0,0]],lamp:[['Tube',90,12,0,0,0],['Pole',10,150,0,0,0],['Shade',100,70,0,0,0]],snowman:[['Ball',120,120,0,0,0],['Ball',86,86,0,0,0],['Ball',58,58,0,0,0],['Tube',56,6,0,0,0],['Tube',36,30,0,0,0]],
 tree:[['Tube',22,50,0,0,0],['Cone',130,80,0,0,0],['Cone',100,70,0,0,0],['Cone',70,60,0,0,0]],cake:[['Tube',170,56,0,0,0],['Tube',118,46,0,0,0],['Tube',70,38,0,0,0],['Pole',5,28,0,-16,0],['Pole',5,28,0,0,0],['Pole',5,28,0,16,0]],trophy:[['Box',80,26,80,0,0],['Tube',22,46,0,0,0],['Cup',90,90,0,0,0]],
 bed:[...four('Box',12,26,12,62,104),['Box',140,16,224,0,0],['Box',132,22,216,0,0],['Box',90,14,40,0,-82]],sofa:[['Box',220,40,90,0,0],['Box',220,60,22,0,-34],['Box',24,30,64,-98,10],['Box',24,30,64,98,10]],shelf:[['Box',10,240,60,-80,0],['Box',10,240,60,80,0],['Box',170,10,60,0,0]],desk:[['Box',50,100,110,-85,0],['Box',12,100,110,104,0],['Box',240,14,130,0,0]],
 phone:[['Box',90,12,100,0,0],['Wedge',80,64,60,0,-14]],temple:[['Box',230,14,150,0,0],['Box',206,14,130,0,0],...[-78,-26,26,78].flatMap(x=>[['Tube',18,96,0,x,-46],['Tube',18,96,0,x,46]]),['Box',206,14,130,0,0],['Prism',210,48,134,0,0]]};
const KIN={'coffee table':'table',hut:'house',spaceship:'rocket',missile:'rocket',lorry:'truck',couch:'sofa','phone stand':'phone','phone holder':'phone',bookshelf:'shelf',bookcase:'shelf','christmas tree':'tree',cupcake:'cake',skyscraper:'tower',fort:'castle',seat:'chair',pagoda:'temple','desk lamp':'lamp',android:'robot',vehicle:'car'},THING=[...Object.keys(KIN),...Object.keys(THINGS)].sort((a,b)=>b.length-a.length).join('|');
SH.Prism=[{k:'Triangle',P:[[0,-50],[80,50],[-80,50]],m:'lift',h:120},[150,100,120]];SH.Shade=[{k:'Shape',P:[[0,-50],[30,-50],[60,50],[54,50],[26,-44],[0,-44]],m:'round'},[100,70]];
// new pieces are let go above the board, so you see them land
const from=(U,up=190)=>U.forEach((p,i)=>where.set(p,{o:[p.o[0],p.o[1]-(S.fall?up+i*26:0),p.o[2]],v:0,at:t}));
function thing(x){const k=KIN[x]||x,R=THINGS[k];solid();S.tool='grab';let U;const n=1+Math.max(0,...parts().map(p=>p.g?+p.g.match(/\d+$/)?.[0]||0:0)),name=`${k==='phone'?'Phone stand':k[0].toUpperCase()+k.slice(1)} ${n}`;const m=edit(L=>{U=[];for(const [s,w,h,d,x,z] of R){const p=make(s,w,h,d,{g:name});p.o=[0,0,0];carry([p],x,z);drop3([p],U);U.push(p)}const at=room(U,[]);carry(U,...at);L.push(...U);S.sel=-1},`${name.replace(/ \d+$/,'')}, ${R.length} pieces`,()=>U);from(U,90);S.v++;panel();return m}
function add(k,n=1,f=1){solid();S.tool='grab';const U=[];const m=edit(L=>{for(let i=0;i<n;i++){const p=make(k);p.s=f;p.o=[0,0,0];const [x,z]=room([p],[]);carry([p],x,z);L.push(p);U.push(p)}S.sel=-1},n>1?`Added ${n} ${k.toLowerCase()}${k==='Box'?'es':k==='Stairs'?'':'s'}`:`Added ${/^[aeiou]/i.test(k)?'an':'a'} ${k.toLowerCase()}`,()=>U);from(U);S.v++;panel();return m}
// find a part by what you call it: "the red ball", "the last box", "the table"
function find(x){let q=x.toLowerCase().replace(/^(?:the|that|this|my|a) /,'');if(/^(?:it|that|this|one|this one|that one)$/.test(q))return goal();const L=parts(),adj=/^(red|big|biggest|small|smallest|first|last|other|top|bottom) /.exec(q)?.[1];if(adj)q=q.slice(adj.length+1);const k=shape(q),T=KIN[q]||q;let R=L.filter(p=>p.g?.toLowerCase().replace(/ \d+$/,'')===(T==='phone'?'phone stand':T));if(R.length)return R[0];R=L.filter(p=>(k&&nameOf(p)===k)||nameOf(p).toLowerCase()===q);if(!R.length&&/^(?:one|piece|part|thing)$/.test(q))R=[...L];const big=p=>dims(p).reduce((a,b)=>a*Math.max(1,b),1);
 if(adj==='red')R=R.filter(p=>p.v===2);if(/big/.test(adj))R.sort((a,b)=>big(b)-big(a));if(/small/.test(adj))R.sort((a,b)=>big(a)-big(b));if(adj==='last')R.reverse();if(adj==='top')R.sort((a,b)=>a.o[1]-b.o[1]);if(adj==='bottom')R.sort((a,b)=>b.o[1]-a.o[1]);if(adj==='other')R=R.filter(p=>p!==L[S.sel]);return R[0]}
function lay_(a,how,b){const x=typeof a==='string'?find(a):a;let y=typeof b==='string'?find(b):b;if(!x)return`There is no ${a.replace(/^the /,'')}`;if(y===x)y=parts().filter(p=>p!==x&&nameOf(p)===nameOf(x))[0];if(!y)return`There is no ${b.replace(/^the /,'')}`;if(!isSolid(x)||!isSolid(y))return'Lift them first, flat drawings cannot stand on anything';let U=team(x),R=riders(U);if(!R.includes(y))U=R;solid();S.fall=true;S.sel=parts().indexOf(x);
 return edit(()=>{const V=team(y),m=mid3(V),u=mid3(team(x)),dx=(m.w+u.w)/2+1,dz=(m.d+u.d)/2+1,at={on:[0,0],left:[-dx,0],right:[dx,0],front:[0,dz],behind:[0,-dz]}[how],c=mid3(team(x));for(const p of U){p.o[0]+=m.x+at[0]-c.x;p.o[2]+=m.z+at[1]-c.z}},`${called(x)} ${{on:'on',left:'left of',right:'beside',front:'in front of',behind:'behind'}[how]} the ${called(y).toLowerCase()}`,()=>U)}
function pile(){let U=units();if(U.length<2)return'Add at least two parts first';solid();S.fall=true;const flatTop=V=>V.some(p=>/Ball|Cone|Pyramid|Egg|Prism|Wedge/.test(nameOf(p)))?1:0,ar=V=>{const m=mid3(V);return m.w*m.d};U.sort((a,b)=>flatTop(a)-flatTop(b)||ar(b)-ar(a));return edit(()=>{U.forEach((V,i)=>{carry(V,0,0);for(const p of V)p.o[1]-=i*2000})},`Stacked ${U.length} parts`,()=>[])}
function row(){const U=units();if(!U.length)return'Nothing to line up yet';solid();return edit(()=>{const M=U.map(mid3),all=M.reduce((a,m)=>a+m.w+16,-16);let x=-all/2;U.forEach((V,i)=>{carry(V,x+M[i].w/2,0);x+=M[i].w+16;for(const p of V)p.o[1]+=0})},'In a row',()=>U.flat())}
function stands(){const U=units();if(!U.length)return'Nothing solid here yet';const all=parts().filter(isSolid);for(const V of U){const up=riders(V),d=lean(V,all.filter(p=>!up.includes(p)),up);if(d){S.sel=all.length?parts().indexOf(V[0]):-1;panel(true);const s=Math.abs(d[0])>Math.abs(d[1])?d[0]>0?'to the right':'to the left':d[1]>0?'towards you':'away from you';return`No. With everything on it, the ${called(V[0]).toLowerCase()} would tip ${s}`}}return U.length>1?'Yes, everything is balanced':'Yes, it stands'}
// tip a whole part over about its own middle
const tip=(p,b)=>{p.r=[p.r[0],b]};
function bore(side){return one(p=>{if(!isSolid(p)||!p.c){return}if(p.k==='Square'&&p.m==='lift'&&!side&&!lies(p)&&Math.abs(p.r[1])<.1){const [w,h,d]=dims(p).map(v=>v/p.s);p.P=rect(w/2,d/2);p.h=h;p.r=[p.r[0],LIE]}const R=p.m==='round'?Math.max(...prof({...p,hole:0}).map(q=>q[0])):Math.min(...along(p.P,72,true).map(q=>Math.hypot(...q)));p.hole=p.hole?Math.min(R*.88,p.hole*1.35):R*.42},p=>!isSolid(p)||!p.c?'Lift it first, then I can drill it':p.ax?'That one already has a hole':'Drilled. Say it again for a wider hole')}
// a design someone else wrote: today/board.json. sizes and places are in mm, y is how high its underside sits.
// leave y out and the piece is dropped onto whatever is below it
function design(D){const num=(v,a,b,z)=>Number.isFinite(+v)&&v!==null?lim(+v,a,b):z,L=[],n0=String(D.name||'Design').slice(0,40);
 for(const q of (Array.isArray(D.pieces)?D.pieces:[]).slice(0,160)){const k=shape(String(q.shape||''));if(!k)continue;const z=(q.size||[]).map(v=>num(v,2,900,0)),p=make(k,z[0],z[1],z[2],{o:[0,0,0]}),rad=PI/180;
  if(q.turn)p.r=[p.r[0]+num(q.turn,-720,720,0)*rad,p.r[1]];if(q.tip)p.r=[p.r[0],p.r[1]+num(q.tip,-360,360,0)*rad];if(q.red)p.v=2;if(q.hole)p.hole=num(q.hole,1,400,10)/2/p.s;if(q.name)p.nm=String(q.name).slice(0,30);if(!q.loose)p.g=`${String(q.group||n0).slice(0,40)} 1`;
  const at=q.at||[0,null,0];carry([p],num(at[0],-900,900,0),num(at[2],-900,900,0));if(at[1]===null||at[1]===undefined)drop3([p],L);else p.o[1]+=FL-num(at[1],0,1500,0)-low([p]);L.push(p)}
 if(!L.length)return null;keep();if(parts().length)st.builds.push({name:n0,parts:L}),st.bi=st.builds.length-1;else Object.assign(book(),{name:n0,parts:L});S.fall=true;S.tool='grab';S.sel=-1;to.e=0;land();solid();{const m=mid3(L),y=-Math.min(...L.map(p=>p.o[1]+skin(p).A[1]));to.z=lim(270/Math.max(60,m.w/2,m.d/2,y),.3,1.7)}from(L,120);S.v++;saveState();return`${n0} is on your board, ${L.length} pieces`}
function spread(v){v=lim(v,0,1);if(!parts().length)return;const was=to.e>.5;if(v>0&&!to.e)solid();to.e=v;if(was!==v>.5)panel(true);wake()}
const again=n=>{S.sel=n;panel();return n>=0?`${nameOf(parts()[n])}, ${mm(parts()[n])}`:''};

/* ---------- drawing with the hand, the mouse or the trackpad ---------- */
function poke(i,s,b){const j=i*4;SS.set(s,j);BB.set(b,j);PP.set([0,0,0,1],j);MM.set([1,4,-2,0],j);RND[j]=(t-F.at)/F.d;if(gl)for(const [k,a] of Object.entries({s:SS,b:BB,p:PP,m:MM,r:RND})){gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferSubData(gl.ARRAY_BUFFER,i*16,a,i*4,4)}}
function inkAt(x,y){if(F.n>=N-8)return;const w=un([x,y,0],cam.y,cam.p);poke(F.n++,[A.x+(Math.random()-.5)*26,A.y+(Math.random()-.5)*26,0,1.6],[...w,2.4])}
function take(k,x,y){active=Date.now();S.auto=false;const U=team(parts()[k]),m=mid3(U),b=see([m.x,low(U),m.z]);grab={k,x,y,x0:x,y0:y,far:0,v:[0,0],at:performance.now(),U,set:new Set(S.fall?riders(U):U),d:[b[0]-x,b[1]-y]};if(k!==S.sel){S.sel=k;panel(true)}}
function down(x,y){active=Date.now();const k=hit(x,y);S.auto=false;const p0=parts()[k];
 if(p0&&isSolid(p0)&&cam.e<.05)return take(k,x,y);
 if(S.tool==='grab'){grab={k,x,y,x0:x,y0:y,far:0,v:[0,0],at:performance.now()};if(k>=0&&k!==S.sel){S.sel=k;panel(true)}return}
 if(!F||t<F.at+1.5*F.d)t=F?F.at+1.6*F.d:t;if(!F)return;F.d=.32;F.at=t-40;F.sw=.1;F.show=false;pen={D:[flatXY(x,y)],k,at:F.n};wake()}
function move(x,y){active=Date.now();
 if(pen){const a=pen.D.at(-1),b=flatXY(x,y),d=dist(a,b),n=Math.floor(d*Z()/3);if(!n)return;for(let i=1;i<=n;i++){const q=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];inkAt(...q);if(S.mirror)inkAt(-q[0],q[1])}pen.D.push(b);wake();return}
 if(!grab)return;const dx=x-grab.x,dy=y-grab.y,now=performance.now(),dt=Math.max(4,now-grab.at);grab.v=[grab.v[0]*.6+dx/dt*.4,grab.v[1]*.6+dy/dt*.4];grab.x=x;grab.y=y;grab.at=now;grab.far+=Math.hypot(dx,dy);
 if(grab.k<0){const w=.008*(grab.slow||1);to.y+=dx*w;to.p=lim(to.p-dy*w,-1.5,1.5);wake();return}
 const p=parts()[grab.k];if(!p)return;if(!grab.kept&&grab.far>4){keep();grab.kept=true}if(!grab.kept)return;if(grab.set){if(grid()||grab.hand)grab.want=true;else{const w=un([dx/Z(),dy/Z(),0],cam.y,cam.p);for(const q of grab.set)for(let i=0;i<3;i++)q.o[i]+=w[i]}falling=true;wake();return}const w=un([dx/Z(),dy/Z(),0],cam.y,cam.p);for(let i=0;i<3;i++)p.o[i]+=w[i];
 for(let i=0;i<Math.min(N,F.n);i++){const j=i*4;if(MM[j+1]===4&&MM[j+2]===grab.k){BB[j]+=w[0];BB[j+1]+=w[1];BB[j+2]+=w[2]}}if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,BB)}for(const g of bits[grab.k]||[])for(let i=0;i<3;i++)g[0][i]+=w[i];wake()}
function up(){if(pen){const {D,k}=pen,was=pen.at;pen=null;if(long(D)<16){F.n=was;S.sel=k===S.sel?-1:k;return panel(true)}
  const r=[cam.y,cam.p],C=clean(D),half=S.mirror&&Math.abs(D[0][0])<28&&Math.abs(D.at(-1)[0])<28&&!C.c;
  edit(()=>{if(half){const R=soft(along(D,40,false)).map(q=>[Math.max(0,q[0]*(D[20*D.length/40|0][0]<0?-1:1)),q[1]]);R[0][0]=R.at(-1)[0]=0;const P=[...R,...R.slice(1,-1).reverse().map(q=>[-q[0],q[1]])],[a,b,c,d]=box(P),m=(b+d)/2;put({k:'Sketch',c:1,P:P.map(q=>[q[0],q[1]-m]),o:un([0,m,0],...r),r})}
   else{put({k:C.k,c:C.c,P:C.P,o:un([...C.mid,0],...r),r});if(S.mirror&&Math.abs(C.mid[0])>20)put({k:C.k,c:C.c,P:C.P.map(q=>[-q[0],q[1]]),o:un([-C.mid[0],C.mid[1],0],...r),r})}S.sel=-1});return}
 if(!grab)return;const g=grab;if(g.want){g.hand?carry3():follow();g.want=false}grab=null;const fast=Math.hypot(...g.v);if(performance.now()-g.at>90)g.v=[0,0];
 if(g.k>=0&&g.kept&&fast>(g.set?3.2:1.9)&&Math.hypot(...g.v)&&(!g.hand||g.x<W*.06||g.x>W*.94||g.y<H*.06)){const q=parts()[g.k],n=called(q),U=team(q);book().parts=parts().filter(p=>!U.includes(p));land();falling=true;S.sel=-1;S.v++;saveState();panel();say(`Threw away the ${n.toLowerCase()}`);return}
 if(g.kept){if(g.set&&land([...g.set]))say('It slid off, there was not enough under it',false);falling=true;S.v++;saveState();panel(true)}else if(g.k<0&&g.far<4&&S.sel>=0){S.sel=-1;panel(true)}}
const drop=()=>{if(pen){F.n=pen.at;pen=null}grab=null};

/* ---------- each frame ---------- */
function tick_(dt){const s=1-Math.exp(-dt*7);if(S.auto)to.y+=dt*.45;for(const k in cam)cam[k]+=(to[k]-cam[k])*s;if(grab?.want){grab.hand?carry3():follow();grab.want=false}falling=flow(dt);
 if(fx.kind){const a=(t-fx.at);if(fx.kind==='scan'){const f=a/1.9;fx.scan=fx.top+(fx.low-fx.top)*f;if(f>1.05){fx.kind='';fx.scan=-9999;report()}}else{const h=H*1.35;fx.go=a<1.5?h*Math.pow(a/1.5,3)+Math.sin(a*60)*Math.max(0,1-a)*2:a<3.1?-h*Math.pow(1-(a-1.5)/1.6,3):0;if(a>3.1){fx.kind='';fx.go=0}}}}
const moving=()=>!!(pen||fx.kind||falling||parts().some(p=>isSolid(p)&&t<seen(p).at+1.1)||Math.abs(to.y-cam.y)+Math.abs(to.p-cam.p)+Math.abs(to.z-cam.z)+Math.abs(to.e-cam.e)+(Math.abs(to.px-cam.px)+Math.abs(to.py-cam.py))*.01>.004);
// looking around: turn, slide, and zoom towards the pointer. a drag follows the mouse exactly, everything else glides
const aim=(k,v,now)=>{to[k]=v;if(now)cam[k]=v},centre=()=>{to.px=to.py=0};
const orbit=(dx,dy,now)=>{S.auto=false;aim('y',to.y+dx*.007,now);aim('p',lim(to.p-dy*.007,-1.5,1.5),now);wake()};
const slide=(dx,dy,now)=>{aim('px',lim(to.px+dx,-W,W),now);aim('py',lim(to.py+dy,-H,H),now);wake()};
const zoomAt=(f,x=W/2+to.px,y=H*.46+to.py)=>{const z=lim(to.z*f,.3,4),r=z/to.z,a=x-W/2,b=y-H*.46;to.z=z;to.px=lim(a-(a-to.px)*r,-W,W);to.py=lim(b-(b-to.py)*r,-H,H);wake()};
const reset=()=>{turnTo(0,0,1);to.e=0;centre();panel(true);return'Front view'};
const start=k=>{fx.kind=k;fx.at=t;if(k==='scan'){const y=bits.flat().map(b=>b[0][1]);fx.top=Math.min(0,...y)-20;fx.low=Math.max(0,...y)+20}active=Date.now();wake()};
function report(){const L=parts();if(!L.length)return;const m=L.map(mesh),v=m.reduce((a,t)=>a+Math.abs(volume(t)),0)/1000,Q=m.flat(2),w=Q.length?[0,1,2].map(k=>Math.round(Math.max(...Q.map(q=>q[k]))-Math.min(...Q.map(q=>q[k])))):null;note=`${many(L.length,'part')}${w?`, ${w[0]} mm wide, ${w[1]} deep, ${w[2]} tall. About ${v*1.24<10?(v*1.24).toFixed(1)+' g':v*1.24<1000?Math.round(v*1.24)+' g':(v*1.24/1000).toFixed(1)+' kg'} if printed solid in PLA`:''}`;panel(true);say(note,false)}

/* ---------- the page ---------- */
const lines=[['Draw','Grab'],['Lift it','Make it round','Flatten it'],['Stack them','Take it apart','Scan it','Launch it','Turntable','Front view'],['Box','Ball','Tube','Cone','Ring','Pyramid','Wheel']];
let listed='';
function view(){const L=parts(),p=L[S.sel],on=x=>x==='Draw'?S.tool==='draw':x==='Grab'?S.tool==='grab':x==='Turntable'?S.auto:x==='Take it apart'?to.e>.5:false,b=(x,say=x)=>`<button data-a="do" data-id="${esc(say)}"${on(x)?' class="on"':''}>${esc(x==='Take it apart'&&to.e>.5?'Put it back':x)}</button>`;after=()=>{marks=[];if(listed!==st.bi+'|'+st.builds.length+hOn){listed=st.bi+'|'+st.builds.length+hOn;$('.builds .on')?.scrollIntoView({block:'nearest'})}};
 return{sig:['b',S.v,st.bi,hOn].join(),pts:model(),all:true,html:`<div class="board${S.tool==='grab'?' grab':''}"></div><header class="top"><div><input id="bname" class="bname" value="${esc(book().name)}" aria-label="Name of this build" autocomplete="off"></div></header>
  <div class="tools">${lines.map((g,i)=>`<div>${g.map(x=>b(x,i===3?'add a '+x:x)).join('')}</div>`).join('')}<div>${`<button data-a="do" data-id="Mirror"${S.mirror?' class="on"':''}>Mirror</button><button data-a="do" data-id="Clean shapes"${S.snap?' class="on"':''}>Clean up shapes</button>`}</div></div>
  <div class="tools far"><div class="builds${hOn?' short':''}">${st.builds.map((q,i)=>`<button data-a="build" data-id="${i}"${i===st.bi?' class="on"':''}>${esc(q.name)}</button>`).join('')}</div><div>${b(hOn?'Hands off':'Use my hands')}${b('New build')}${L.length?b('Save for 3D printing'):''}</div></div>
  ${p?`<div class="picked"><p>${p.g?`${esc(called(p))}: `:''}${esc(p.g?nameOf(p).toLowerCase():nameOf(p))}, ${mm(p)}</p><div class="acts">${['Bigger','Smaller',p.g?'Ungroup':'Taller',...(isSolid(p)&&p.c&&!p.g?['Drill it']:[]),'Red','Copy it','Throw it away'].map(x=>b(x)).join('')}</div></div>`:L.length?'':`<p class="picked">Add a box and drag it, draw anything, or say “make a table”</p>`}`}}

/* ---------- the words it knows. every button above says one of these ---------- */
const size=(f,m)=>all(U=>{if(U.length<2||!isSolid(U[0])){const p=U[0],y=isSolid(p)?low([p]):0;p.s=lim(p.s*f,.1,8);if(isSolid(p))p.o[1]+=y-low([p]);return}const c=mid3(U),y=low(U);for(const p of U){p.s=lim(p.s*f,.05,12);p.o=[c.x+(p.o[0]-c.x)*f,y+(p.o[1]-y)*f,c.z+(p.o[2]-c.z)*f]}},m),nudge={left:[-60,0,0],right:[60,0,0],up:[0,-60,0],down:[0,60,0],forward:[0,0,60],closer:[0,0,60],back:[0,0,-60],backward:[0,0,-60]};
const RULES=[
 [new RegExp(`^(?:(?:make|build|create|add|draw|give|get|design|show) )?(?:me )?(?:a |an |another |the )?(?:simple |little |small |big |new |nice )?(${THING})$`),m=>thing(m[1])],
 [new RegExp(`^(?:make |build |add |give me |draw )?(?:me )?(?:a )?(?:tower|stack|pile) of (\\d+|\\w+) (?:${ANY})(?:es|s)?$`),m=>{const n=lim(+m[1]||NUM[m[1]]||3,1,12),k=shape(m[0].split(' ').at(-1));solid();S.tool='grab';const U=[];const r=edit(L=>{for(let i=0;i<n;i++){const p=make(k);p.s=n>4?.6:.8;p.o=[0,0,0];if(!i)U.at=room([p],[]);carry([p],...U.at);p.o[1]=-i*900;L.push(p);U.push(p)}S.sel=-1},`${n} high`,()=>[]);from(U);S.v++;panel();return r}],
 [new RegExp(`^(?:add |make |draw |give me |put (?:in |down )?|drop )?(?:me )?(\\d+|two|three|four|five|six|seven|eight|nine|ten) (?:more )?((?:${ANY})(?:es|s)?)$`),m=>add(shape(m[2]),lim(+m[1]||NUM[m[1]],1,12))],
 [/^(?:put|stack|place|set|move|drop|stick|sit|lay) (.+?) (?:right )?(on top of|onto|on|over|next to|beside|to the left of|left of|to the right of|right of|in front of|behind) (.+)$/,m=>{const a=/^(?:a|an|another|one more) (?:(big|small) )?(.+)$/.exec(m[1]),k=a&&shape(a[2]),K=a&&(KIN[a[2]]||a[2]);if(a&&(k||THINGS[K])){const b=/^(?:there|here|it|that|this|top)$/.test(m[3])?goal():find(m[3]),r=k?add(k,1,{big:1.6,small:.6}[a[1]]||1):thing(K);if(!b||/^(?:there|here)$/.test(m[3]))return r;const p=parts().at(-1);return lay_(p,/left/.test(m[2])?'left':/right of|next|beside/.test(m[2])?'right':/front/.test(m[2])?'front':/behind/.test(m[2])?'behind':'on',b)}return lay_(m[1],/left/.test(m[2])?'left':/right of|next|beside/.test(m[2])?'right':/front/.test(m[2])?'front':/behind/.test(m[2])?'behind':'on',m[3])}],
 [/^(?:stack|pile)(?: (?:them|it|these|those|everything|all|all of (?:them|it)))?(?: up)?$|^(?:make|build) (?:a |it a )?(?:stack|pile)$/,()=>pile()],
 [/^(?:line|put) (?:them|everything|it all|these)(?: all)?(?: up)?(?: in a (?:row|line))?$|^in a (?:row|line)$/,()=>row()],
 [/(?:will|does|would|is) (?:it|this|that) (?:stand|fall|tip|balance|hold|stable)|\bbalanced?\b|\bstable\b|^test it/,()=>stands()],
 [/^(?:drill|bore)\b|(?:put|make|cut|add|drill|punch) (?:a )?(?:\w+ )?hole|^hollow/,m=>bore(/side|front|across/.test(m.input))],[/^(?:fill|close|remove|plug) (?:in )?(?:the |that )?hole/,()=>one(p=>{delete p.hole},'Filled in')],
 [/^(?:lay|put|tip|knock|push) (?:it |that |this )?(?:down|over|flat)(?: on (?:its|the) side)?$|^lay down$/,()=>one(p=>{tip(p,lies(p)?0:LIE)},'Tipped over')],[/^(?:stand|set) (?:it |that |this )?(?:up|upright)(?: straight)?$/,()=>one(p=>{tip(p,0)},'Standing up')],[/^(?:flip|turn) (?:it |that |this )?(?:upside down|over)$/,()=>one(p=>{tip(p,Math.abs(Math.cos(p.r[1])+1)<.1?0:lies(p)?-p.r[1]:PI)},'Upside down')],
 [/^(?:turn|rotate|twist|spin) (?:it |that |this )?(?:by )?(\d+)(?: degrees?)?(?: (left|right))?$/,m=>{const a=(m[2]==='left'?-1:1)*m[1]*PI/180;return all(U=>{const c=isSolid(U[0])?mid3(U):{x:U[0].o[0],z:U[0].o[2]};for(const p of U){const [x,,z]=un([p.o[0]-c.x,0,p.o[2]-c.z],a,0);p.o[0]=c.x+x;p.o[2]=c.z+z;p.r=[p.r[0]+a,p.r[1]]}},`Turned ${m[1]} degrees`)}],
 [/^(?:turn |switch )?(?:the )?gravity (on|off)$|^(?:let (?:it|them|everything) )(float|fall)$|^zero gravity$|^no gravity$/,m=>{const on=(m[1]||m[2])==='on'||(m[1]||m[2])==='fall';S.fall=on;if(on)solid();return edit(()=>{},on?'Things fall again':'Parts stay where you leave them')}],
 [/^(?:ungroup|separate|split|take the pieces|loose)(?: (?:it|them|that|this|the pieces))?$/,()=>{const p=goal();if(!p?.g)return'That is one piece already';const U=team(p);return edit(()=>U.forEach(q=>delete q.g),'Now every piece is loose')}],
 [/^(?:group|join|glue|weld|attach|merge|combine)(?: (?:it|them|that|this|everything|all|the pieces))?(?: together)?$/,()=>{const L=parts().filter(isSolid),n=1+Math.max(0,...parts().map(p=>p.g?+p.g.match(/\d+$/)?.[0]||0:0));if(L.length<2)return'Add at least two parts first';return edit(()=>L.forEach(p=>p.g=`Group ${n}`),`Joined ${L.length} parts. They move as one`)}],
 [/^(?:make (?:it|that|this) )?(wider|narrower|taller|shorter|deeper|shallower)$/,m=>one(p=>{if(!isSolid(p))return;stretch(p,/wide|narrow/.test(m[1])?0:/tall|short/.test(m[1])?1:2,/wider|taller|deeper/.test(m[1])?1.3:1/1.3)},m[1][0].toUpperCase()+m[1].slice(1))],
 [/^(?:let me |start )?(?:draw|drawing|pen|sketch)(?: mode| something)?$/,()=>{S.tool='draw';panel(true);return'Draw'}],
 [/^(?:let me )?(?:grab|move|hand|hold)(?: mode| things| it)?$/,()=>{S.tool='grab';panel(true);return'Grab a part to move it. Drag beside it to turn everything'}],
 [/^(?:lift|raise|pull|extrude)(?: (?:it|that|this))?(?: (?:up|out))?$|(?:make|turn) (?:it|that|this) (?:into )?(?:a )?(?:3 ?d|three ?d)/,()=>{solid();return one(p=>{if(p.m==='lift')p.h*=1.4;else{S.tool='grab';p.m='lift';if(S.fall)p.r=[p.r[0],p.r[1]<-.9?LIE:0];p.h=p.h||lim(Math.min(...dims({...p,m:'flat'}).filter(v=>v>1).concat(90))/p.s*.7,24,110);delete p.ax}},p=>`${nameOf(p)}`)}],
 [/round|revolve|\blathe\b|spin (?:it|that) into/,()=>{solid();return one(p=>{if(p.k!=='Text'){S.tool='grab';p.m='round';delete p.nm;delete p.g;if(S.fall)p.r=[p.r[0],0]}},p=>`Now it is ${/^[aeiou]/i.test(nameOf(p))?'an':'a'} ${nameOf(p).toLowerCase()}`)}],
 [/^(?:flatten|flat)\b/,()=>one(p=>{p.m='flat';delete p.ax;delete p.nm;delete p.n;delete p.g},'Flat again')],
 [/explode|(?:take|break|pull|blow) (?:it |that |this |everything )?(?:apart|up)|show (?:me )?(?:the )?(?:inside|parts)/,()=>{const on=to.e<.5;to.e=on?1:0;if(on)solid();panel(true);return on?'Taken apart':'Back together'}],
 [/put (?:it|everything|that) back|together|assemble|^close it/,()=>{to.e=0;panel(true);return'Back together'}],
 [/^(?:scan|measure|analy[sz]e|how (?:big|heavy|much))/,()=>{if(!parts().length)return'Nothing to scan yet';solid();start('scan');return'Scanning'}],
 [/^(?:launch|fly|lift ?off|blast off|take off|fire)/,()=>{if(!parts().length)return'Nothing to launch yet';start('launch');return'Launching'}],
 [/^(?:turntable|spin|rotate|keep (?:turning|spinning))(?: (?:it|that|this|around))*$/,()=>{S.auto=!S.auto;if(S.auto)solid();panel(true);return S.auto?'Turning':'Stopped'}],
 [/^(?:stop|freeze|hold still)(?: (?:it|turning|spinning))?$/,()=>{S.auto=false;to.y=cam.y;panel(true);return'Stopped'}],
 [/^(?:turn|rotate|spin|look)(?: (?:it|that))? (?:to the )?(left|right|up|down)/,m=>{const d=m[1];if(d==='left')to.y-=.7;if(d==='right')to.y+=.7;if(d==='up')to.p=lim(to.p+.5,-1.5,1.5);if(d==='down')to.p=lim(to.p-.5,-1.5,1.5);wake();return`Turned ${d}`}],
 [/^(?:show (?:me )?)?(?:the |from the )?(front|side|top|back|corner)(?: view)?$/,m=>{turnTo(...{front:[0,0],side:[PI/2,0],top:[0,-1.5],back:[PI,0],corner:[-.62,-.42]}[m[1]]);S.auto=false;centre();panel(true);return`${m[1][0].toUpperCase()+m[1].slice(1)} view`}],
 [/zoom in|^closer|come closer/,()=>{to.z=lim(to.z*1.35,.3,4);wake();return'Closer'}],[/zoom out|further|farther|^back up/,()=>{to.z=lim(to.z/1.35,.3,4);wake();return'Further away'}],[/^(?:reset|recenter|fit)(?: (?:the )?view)?$/,reset],
 [/(?:make|set) (?:it|that|this) (\d+(?:\.\d+)?) ?(mm|millimet\w+|cm|centimet\w+)?(?: (wide|across|tall|high|long|deep|thick))?/,m=>{const v=+m[1]*(/^c/.test(m[2]||'')?10:1),k=/tall|high|long/.test(m[3]||'')?1:/deep|thick/.test(m[3]||'')?2:0;return one(p=>{const d=dims(p)[k];if(!d||d<.5)return;if(m[3]&&isSolid(p))stretch(p,k,v/d);else p.s=lim(p.s*v/d,.02,20)},p=>`${nameOf(p)}, ${mm(p)}`)}],
 [/bigger|larger|^double|scale up|grow/,m=>size(/double/.test(m.input)?2:1.25,'Bigger')],[/smaller|^half|scale down|shrink/,m=>size(/half/.test(m.input)?.5:.8,'Smaller')],
 [/thicker|deeper|taller|longer/,()=>{solid();return one(p=>{if(p.m==='lift')p.h*=1.35;else if(p.m==='round')p.P=p.P.map(q=>[q[0],q[1]*1.25]);else{p.m='lift';p.h=40}},'Thicker')}],[/thinner|shallower|shorter/,()=>one(p=>{if(p.m==='lift')p.h/=1.35;else p.P=p.P.map(q=>[q[0],q[1]/1.25])},'Thinner')],
 [/^(?:make (?:it|that) |paint (?:it|that) )?(red|dark|light|normal|plain)$/,m=>all(U=>{const w=U[0].v===2?1:2;U.forEach(p=>p.v=m[1]==='red'?w:m[1]==='light'?.55:1)},m[1]==='red'?'Colour changed':'Changed')],
 [/^(?:move|push|slide|nudge) (?:it |that |this )?(?:to the )?(left|right|up|down|forward|closer|back|backward)/,m=>all(U=>U.forEach(p=>{p.o=p.o.map((v,i)=>v+nudge[m[1]][i])}),`Moved ${m[1]}`)],
 [/^(?:copy|duplicate|clone|another)/,()=>{const p=goal();if(!p)return'Draw something first';const U=team(p),n=1+Math.max(0,...parts().map(q=>q.g?+q.g.match(/\d+$/)?.[0]||0:0)),C=U.map(q=>({...JSON.parse(JSON.stringify(q)),...(q.g?{g:q.g.replace(/\d+$/,n)}:{})}));const r=edit(L=>{if(isSolid(p)){const at=room(C,[]);carry(C,...at)}else C.forEach(q=>q.o[0]+=dims(q)[0]+24);L.push(...C);S.sel=L.length-1},'Copied',()=>C.filter(isSolid));if(isSolid(p)){from(C,90);S.v++;panel()}return r}],
 [/^(?:clear|erase|delete|wipe|remove) (?:everything|all|the board|it all)|^start over/,()=>edit(L=>{L.length=0;S.sel=-1;to.e=0},'Cleared')],
 [/throw (?:it|that|this) away|^(?:delete|remove|trash|erase)(?: (?:it|that|this))?$|get rid of/,()=>{const p=goal();if(!p)return'Nothing to throw away';const U=team(p);return edit(()=>{book().parts=parts().filter(q=>!U.includes(q));S.sel=-1},`Threw away the ${called(p).toLowerCase()}`)}],
 [/^(?:select |pick )?(?:the )?(next|previous|last|first)(?: (?:part|one|piece))?$/,m=>{const n=parts().length;if(!n)return'Nothing here yet';return again(m[1]==='first'?0:m[1]==='last'?n-1:((S.sel<0?m[1]==='next'?-1:0:S.sel)+(m[1]==='next'?1:-1)+n)%n)}],
 [/^(?:select |pick |grab )(?:the )?(?!next|previous|last$|first$|nothing)(.+)$/,m=>{const p=find(m[1]);return p?again(parts().indexOf(p)):`There is no ${m[1]}`}],[/^(?:select nothing|deselect|let go|unselect)/,()=>{again(-1);return'Let go'}],
 [/mirror/,()=>{S.mirror=!S.mirror;S.tool='draw';panel(true);return S.mirror?'Mirror on. Draw one half beside the middle':'Mirror off'}],
 [/clean(?: up)? shapes|free ?hand|snap/,()=>{S.snap=!S.snap;panel(true);return S.snap?'Rough shapes will be cleaned up':'Lines stay exactly as you draw them'}],
 [/^(?:write|type|spell)(?: out)? (.+)/,m=>{const x=m[1].slice(0,40).replace(/^./,c=>c.toUpperCase()),w=words(x,0,0,820,240,120,1500,true).pts,[a,b,c,d]=box(w);return edit(()=>put({k:'Text',t:x,c:0,P:w.map(q=>[+(q[0]-(a+c)/2).toFixed(1),+(q[1]-(b+d)/2).toFixed(1)])}),`Wrote ${x}`)}],
 [/^(?:save (?:it |this )?as|call (?:it|this)|name (?:it|this)|rename (?:it|this)(?: to)?) (.+)/,m=>{const x=m[1].replace(/^./,c=>c.toUpperCase()).slice(0,40);keep();book().name=x;saveState();panel(true);return`Saved as ${x}`}],
 [/(?:3 ?d|three ?d)[ -]?print|^print|\bexport\b|\bstl\b/,()=>{if(!parts().some(p=>mesh(p).length))return'Draw a shape first';const x=stl(),f=book().name.replace(/[^\w\u4e00-\u9fff -]/g,'').trim()||'build';if(mac)mac.postMessage({export:x,filename:f+'.stl'});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x]));a.download=f+'.stl';a.click()}return parts().some(p=>p.k==='Text')?'Words are left out of the file. Choose where to save it':'Choose where to save the file'}],
 [/^(?:new|start a new|blank)(?: build| one| board| page)?$/,()=>{keep();st.builds.push({name:`Build ${st.builds.length+1}`,parts:[]});st.bi=st.builds.length-1;S.sel=-1;S.v++;to.e=0;turnTo(0,0,1);centre();saveState();panel();return'A clean board'}],
 [/^(?:delete|remove) (?:this|the) build$/,()=>{keep();st.builds.splice(st.bi,1);st.bi=0;S.sel=-1;S.v++;book();saveState();panel();return'Build removed'}],
 [/^(?:open|load|bring back|show me) (?:the |my )?(.+)$/,m=>{const i=st.builds.findIndex(b=>b.name.toLowerCase()===m[1].trim());return i<0?null:open(i)}],
 [new RegExp(`^(?:add |make |draw |give me |create |build |drop |place )?(?:me )?(?:a |an |another |one more )?(?:(big|small|tiny|huge) )?(${ANY})(?: please)?$`),m=>add(shape(m[2]),1,{big:1.6,small:.6,tiny:.35,huge:2.4}[m[1]]||1)]];
RULES.push([/^(?:add |make |draw |give me )?(?:me )?(?:a |an |another )?(circle|square|rectangle|triangle|line)$/,m=>{const k={circle:['Circle',oval(80,80)],square:['Square',rect(75,75)],rectangle:['Square',rect(110,65)],triangle:['Triangle',[[0,-85],[90,70],[-90,70]]],line:['Line',[[-110,0],[110,0]]]}[m[1]],n=parts().length;return edit(()=>put({k:k[0],P:k[1],c:m[1]==='line'?0:1,o:[lim(n?Math.ceil(n/2)*190*(n%2?1:-1):0,-420,420),0,0]}),`Drew a ${m[1]}`)}]);
const open=i=>{centre();st.bi=i;S.sel=-1;S.v++;to.e=0;saveState();panel();return book().name};
const order=q=>{for(const [r,f] of RULES){const m=r.exec(q);if(m){if(/^\^\(\?:open/.test(r.source)&&!st.builds?.some(b=>b.name.toLowerCase()===m[1].trim()))continue;return()=>f(m)}}return null};
const gone=()=>{drop();for(const p of parts())where.delete(p);S.auto=false;fx.kind='';fx.go=0;fx.scan=-9999};
return{orbit,slide,zoomAt,reset,hold,near,S,cam,to,fx,un,see,view,down,move,up,drop,hit,order,open,tick:tick_,moving,gone,ctr,Z,parts,book,mesh,volume,stl,clean,dims,nameOf,bump:()=>{S.v++;S.sel=-1},ANY,THING,design,spread,paint:paint3,unload,land,stands,drawing:()=>!!pen,holding:()=>!!grab,body(){const L=parts();if(!L.length)return null;const G=L.map(dots),n=G.reduce((a,g)=>a+g.length,0),o=[];let m=1;L.forEach((p,i)=>G[i].forEach((q,j)=>{if((j*.618034)%1>820/n)return;const w=place3(p,q);m=Math.max(m,Math.hypot(...w));o.push([...w,p.v===2?2:.45+q[3]*.5,1])}));return o.map(q=>[q[0]/m*1.05,q[1]/m*1.05,q[2]/m*1.05,q[3],q[4]])}}
})();
