/* The workshop: draw in dots, lift the drawing into 3D, take it apart, throw it away, save it for a 3D printer.
   A part is an outline and what was done to it: flat, lifted (pulled towards you) or round (spun about its middle).
   One unit is one millimetre. x goes right, y goes down, z comes towards you. */
const WS=(()=>{
const S={sel:-1,tool:'draw',mirror:false,auto:false,snap:true,v:0},cam={y:0,p:0,z:1,e:0},to={y:0,p:0,z:1,e:0},fx={at:0,kind:'',go:0,scan:-9999,top:0,low:0};
let pen=null,grab=null,bits=[],note='';
const PI=Math.PI,TAU=PI*2,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const un=(q,a,b)=>{let k=Math.cos(b),e=Math.sin(b);const y=q[1]*k+q[2]*e,z=q[2]*k-q[1]*e;k=Math.cos(a);e=Math.sin(a);return[q[0]*k-z*e,y,z*k+q[0]*e]};
const book=()=>{st.builds??=[];if(!st.builds.length)st.builds.push({name:'First build',parts:[]});st.bi=lim(st.bi||0,0,st.builds.length-1);return st.builds[st.bi]},parts=()=>book().parts;
const ctr=()=>({x:W/2,y:H*.46}),Z=()=>cam.z*lim(Math.min(W/1240,H/780),.45,1);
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
const nameOf=p=>p.m==='round'?({Circle:p.ax?'Ring':'Ball',Oval:'Egg',Square:'Tube',Triangle:'Cone'}[p.k]||'Turned shape'):p.m==='lift'?({Circle:'Tube',Oval:'Tube',Square:'Box',Triangle:'Prism',Text:p.t}[p.k]||'Lifted shape'):p.k==='Text'?p.t:p.k;
const prof=p=>{const P=p.P.map(q=>[q[0]-(p.ax||0),q[1]]);if(p.c)return cutR(P);const x=P[0][0];return P.map(q=>[Math.abs(q[0]-x),q[1]])};
function dots(p){const o=[],P=p.P,n=lim(Math.round(long(P,p.c)*p.s/2.6),50,620),h=(p.h||0)/2;
 if(p.k==='Text'){for(const z of p.m==='lift'?[-h,0,h]:[0])for(const q of P)o.push([q[0],q[1],z,z===h||!h?1:.5]);return o}
 if(p.m==='round'){const R=prof(p),shut=p.c,E=[];let all=0;for(let i=0;i<R.length-(shut?0:1);i++){const a=R[i],b=R[(i+1)%R.length];if(a[0]<.5&&b[0]<.5)continue;const w=dist(a,b)*(a[0]+b[0])/2;if(w<=0)continue;E.push([a,b,all,w]);all+=w}
  const m=lim(Math.round(all*TAU*p.s*p.s/42),420,1500);let k=0;for(let i=0;i<m&&E.length;i++){const s=all*(i+.5)/m;while(k<E.length-1&&E[k][2]+E[k][3]<s)k++;const [a,b,s0,w]=E[k],f=(s-s0)/w,u=i*2.39996,r=a[0]+(b[0]-a[0])*f;o.push([r*Math.cos(u),a[1]+(b[1]-a[1])*f,r*Math.sin(u),.72])}
  if(R.length<10)for(const q of R)if(q[0]>2){const c=lim(Math.round(q[0]*p.s),36,150);for(let i=0;i<c;i++)o.push([q[0]*Math.cos(i/c*TAU),q[1],q[0]*Math.sin(i/c*TAU),1])}return o}
 const L=along(P,n,p.c),lift=p.m==='lift';for(const z of lift?[h,-h]:[0])for(const q of L)o.push([q[0],q[1],z,1]);
 if(lift){const v=Math.max(3,Math.round(h*2*p.s/9)),each=Math.max(2,Math.round(n/70));for(let i=0;i<n;i+=each)for(let j=1;j<v;j++)o.push([L[i][0],L[i][1],-h+2*h*j/v,.62]);if(p.k==='Square'||p.k==='Triangle'||p.k==='Shape')for(const q of P)for(let j=0;j<v*2;j++)o.push([q[0],q[1],-h+h*j/v,1])}
 if(p.c){const [a,b,c,d]=box(P),g=Math.max(7/p.s,Math.sqrt(Math.abs(area(P))/240));for(const z of lift?[h,-h]:[0])for(let y=b+g/2;y<d;y+=g)for(let x=a+g/2;x<c;x+=g)if(inside(P,x,y))o.push([x,y,z,.34])}
 return o}
const place3=(p,q)=>{const w=un([q[0]*p.s,q[1]*p.s,q[2]*p.s],p.r[0],p.r[1]);return[w[0]+p.o[0],w[1]+p.o[1],w[2]+p.o[2]]};
function model(){const L=parts(),o=[],n=L.length,mid=[0,1,2].map(k=>L.reduce((a,p)=>a+p.o[k],0)/Math.max(1,n));bits=[];
 // the board: a sheet of faint dots, so you can tell which way it is turned
 for(let y=-6;y<=6;y++)for(let x=-11;x<=11;x++)o.push([x*46,y*46,1.7,.2,-1,0,4,0,0,0,0,1]);
 if(S.mirror)for(let y=-70;y<=70;y++)o.push([0,y*4,1.5,.5,-1,0,4,0,0,0,0,1]);
 const G=L.map(dots),all=G.reduce((a,g)=>a+g.length,0),keep_=Math.min(1,10600/Math.max(1,all));
 L.forEach((p,i)=>{const at=[];G[i].forEach((q,j)=>{if(keep_<1&&(j*.618034)%1>keep_)return;const w=place3(p,q);let e;
   if(n>1)e=[(p.o[0]-mid[0])*.9,(p.o[1]-mid[1])*.9+(i-(n-1)/2)*34,(p.o[2]-mid[2])*.9];else{const a=Math.floor((Math.atan2(w[2]-p.o[2],w[0]-p.o[0])+PI)/TAU*5.999),c=(a+.5)/6*TAU-PI;e=[Math.cos(c)*62,Math.sign(w[1]-p.o[1])*48,Math.sin(c)*62]}
   o.push([w[0],w[1],Math.max(1.5,q[3]>.9?2.2:1.8),p.v===2?2:Math.min(1,q[3]*(p.v||1)),i,0,4,w[2],...e,1]);if(j%4===0)at.push([w,e])});bits.push(at)});return o}
const hit=(x,y)=>{let b=20,k=-1;bits.forEach((g,i)=>{for(const [w,e] of g){const q=see(w,e),d=Math.hypot(q[0]-x,q[1]-y);if(d<b-(k===i?0:.01)){b=d;k=i}}});return k};

/* ---------- numbers and the file for the printer ---------- */
const dims=p=>{const [a,b,c,d]=box(p.P);if(p.m==='round'){const R=prof(p),r=Math.max(...R.map(q=>q[0])),[,y0,,y1]=box(R);return[r*2*p.s,(y1-y0)*p.s,r*2*p.s]}return[(c-a)*p.s,(d-b)*p.s,p.m==='lift'?p.h*p.s:0]};
const mm=p=>dims(p).filter(v=>v>=.5).map(v=>Math.round(v)).join(' × ')+' mm';
function ears(P){const I=P.map((_,i)=>i),o=[],s=Math.sign(area(P))||1,x=(a,b,c)=>((P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1]))*s;let guard=0;
 while(I.length>3&&guard++<5000){let ok=false;for(let i=0;i<I.length;i++){const a=I[(i-1+I.length)%I.length],b=I[i],c=I[(i+1)%I.length];if(x(a,b,c)<=1e-9)continue;if(I.some(k=>k!==a&&k!==b&&k!==c&&x(a,b,k)>=0&&x(b,c,k)>=0&&x(c,a,k)>=0))continue;o.push([a,b,c]);I.splice(i,1);ok=true;break}if(!ok)I.splice(0,1)}if(I.length===3)o.push([...I]);return o}
function mesh(p){const t=[];if(p.k==='Text')return t;let P=p.P,shut=p.c;
 if(p.m==='round'){const R=shut?prof(p):prof(p).concat([[0,prof(p).at(-1)[1]],[0,prof(p)[0][1]]]),n=48,at=(q,i)=>[q[0]*Math.cos(i/n*TAU),q[1],q[0]*Math.sin(i/n*TAU)];
  for(let e=0;e<R.length;e++){const a=R[e],b=R[(e+1)%R.length];if(a[0]<1e-6&&b[0]<1e-6||dist(a,b)<1e-9)continue;for(let i=0;i<n;i++){const j=(i+1)%n;if(a[0]>1e-6)t.push([at(a,i),at(b,i),at(a,j)]);if(b[0]>1e-6)t.push([at(b,i),at(b,j),at(a,j)])}}}
 else{if(!shut){const w=2/p.s,A=[],B=[];P.forEach((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=dist(a,b)||1,nx=-(b[1]-a[1])/l*w,ny=(b[0]-a[0])/l*w;A.push([q[0]+nx,q[1]+ny]);B.unshift([q[0]-nx,q[1]-ny])});P=[...A,...B]}
  const h=(p.m==='lift'?p.h:(shut?2:4)/p.s)/2;for(const [a,b,c] of ears(P)){t.push([[...P[a],h],[...P[b],h],[...P[c],h]]);t.push([[...P[a],-h],[...P[c],-h],[...P[b],-h]])}
  P.forEach((a,i)=>{const b=P[(i+1)%P.length];t.push([[...a,h],[...a,-h],[...b,h]],[[...b,h],[...a,-h],[...b,-h]])})}
 const out=t.map(f=>f.map(q=>{const w=place3(p,q);return[w[0],-w[2],-w[1]]})),vol=volume(out);if(vol<0)out.forEach(f=>f.reverse());return out}
const volume=t=>t.reduce((s,[a,b,c])=>s+(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6,0);
function stl(){const f=v=>v.toFixed(3),low=Math.min(...parts().flatMap(p=>mesh(p).flat().map(q=>q[2])));let o='solid today\n';for(const p of parts())for(const [a,b,c] of mesh(p)){const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;o+=`facet normal ${n.map(x=>f(x/l)).join(' ')}\nouter loop\n${[a,b,c].map(q=>`vertex ${f(q[0])} ${f(q[1])} ${f(q[2]-low)}\n`).join('')}endloop\nendfacet\n`}return o+'endsolid today\n'}

/* ---------- changing things ---------- */
const turnTo=(y,p,z=to.z)=>{const k=Math.round((cam.y-y)/TAU)*TAU;to.y=y+k;to.p=p;to.z=z},solid=()=>{if(Math.abs(to.p)<.12&&Math.abs(Math.sin(to.y))<.12)turnTo(-.62,.38)};
const edit=(fn,msg)=>{keep();fn(parts());S.v++;S.sel=Math.min(S.sel,parts().length-1);saveState();panel();return msg};
const goal=()=>parts()[S.sel>=0?S.sel:parts().length-1],one=(fn,msg)=>{const p=goal();if(!p)return'Draw something first';edit(()=>fn(p));return typeof msg==='function'?msg(p):msg};
const put=p=>{parts().push({s:1,m:'flat',h:0,v:1,r:[0,0],o:[0,0,0],...p})};
function add(k){const n=parts().length,x=n?Math.ceil(n/2)*190*(n%2?1:-1):0,base={o:[lim(x,-420,420),0,0]},M={Box:{k:'Square',c:1,P:rect(70,70),m:'lift',h:140},Ball:{k:'Circle',c:1,P:oval(80,80),m:'round'},Tube:{k:'Square',c:1,P:rect(45,85),m:'round'},Cone:{k:'Triangle',c:1,P:[[0,-90],[70,80],[-70,80]],m:'round'},Ring:{k:'Circle',c:1,P:oval(20,20,24),ax:-72,m:'round',r:[0,-.9]}};solid();return edit(()=>put({...base,...M[k]}),`Added a ${k.toLowerCase()}`)}
const again=n=>{S.sel=n;panel();return n>=0?`${nameOf(parts()[n])}, ${mm(parts()[n])}`:''};

/* ---------- drawing with the hand, the mouse or the trackpad ---------- */
function poke(i,s,b){const j=i*4;SS.set(s,j);BB.set(b,j);PP.set([0,0,0,1],j);MM.set([1,4,-2,0],j);RND[j]=(t-F.at)/F.d;if(gl)for(const [k,a] of Object.entries({s:SS,b:BB,p:PP,m:MM,r:RND})){gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferSubData(gl.ARRAY_BUFFER,i*16,a,i*4,4)}}
function inkAt(x,y){if(F.n>=N-8)return;const w=un([x,y,0],cam.y,cam.p);poke(F.n++,[A.x+(Math.random()-.5)*26,A.y+(Math.random()-.5)*26,0,1.6],[...w,2.4])}
function down(x,y){active=Date.now();const k=hit(x,y);S.auto=false;
 if(S.tool==='grab'){grab={k,x,y,x0:x,y0:y,far:0,v:[0,0],at:performance.now()};if(k>=0&&k!==S.sel){S.sel=k;panel(true)}return}
 if(!F||t<F.at+1.5*F.d)t=F?F.at+1.6*F.d:t;if(!F)return;F.d=.32;F.at=t-40;F.sw=.1;F.show=false;pen={D:[flatXY(x,y)],k,at:F.n};wake()}
function move(x,y){active=Date.now();
 if(pen){const a=pen.D.at(-1),b=flatXY(x,y),d=dist(a,b),n=Math.floor(d*Z()/3);if(!n)return;for(let i=1;i<=n;i++){const q=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];inkAt(...q);if(S.mirror)inkAt(-q[0],q[1])}pen.D.push(b);wake();return}
 if(!grab)return;const dx=x-grab.x,dy=y-grab.y,now=performance.now(),dt=Math.max(4,now-grab.at);grab.v=[grab.v[0]*.6+dx/dt*.4,grab.v[1]*.6+dy/dt*.4];grab.x=x;grab.y=y;grab.at=now;grab.far+=Math.hypot(dx,dy);
 if(grab.k<0){to.y+=dx*.008;to.p=lim(to.p-dy*.008,-1.5,1.5);wake();return}
 const p=parts()[grab.k];if(!p)return;if(!grab.kept&&grab.far>4){keep();grab.kept=true}if(!grab.kept)return;const w=un([dx/Z(),dy/Z(),0],cam.y,cam.p);for(let i=0;i<3;i++)p.o[i]+=w[i];
 for(let i=0;i<Math.min(N,F.n);i++){const j=i*4;if(MM[j+1]===4&&MM[j+2]===grab.k){BB[j]+=w[0];BB[j+1]+=w[1];BB[j+2]+=w[2]}}if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,BB)}for(const g of bits[grab.k]||[])for(let i=0;i<3;i++)g[0][i]+=w[i];wake()}
function up(){if(pen){const {D,k}=pen,was=pen.at;pen=null;if(long(D)<16){F.n=was;S.sel=k===S.sel?-1:k;return panel(true)}
  const r=[cam.y,cam.p],C=clean(D),half=S.mirror&&Math.abs(D[0][0])<28&&Math.abs(D.at(-1)[0])<28&&!C.c;
  edit(()=>{if(half){const R=soft(along(D,40,false)).map(q=>[Math.max(0,q[0]*(D[20*D.length/40|0][0]<0?-1:1)),q[1]]);R[0][0]=R.at(-1)[0]=0;const P=[...R,...R.slice(1,-1).reverse().map(q=>[-q[0],q[1]])],[a,b,c,d]=box(P),m=(b+d)/2;put({k:'Sketch',c:1,P:P.map(q=>[q[0],q[1]-m]),o:un([0,m,0],...r),r})}
   else{put({k:C.k,c:C.c,P:C.P,o:un([...C.mid,0],...r),r});if(S.mirror&&Math.abs(C.mid[0])>20)put({k:C.k,c:C.c,P:C.P.map(q=>[-q[0],q[1]]),o:un([-C.mid[0],C.mid[1],0],...r),r})}S.sel=-1});return}
 if(!grab)return;const g=grab;grab=null;const fast=Math.hypot(...g.v);if(performance.now()-g.at>90)g.v=[0,0];
 if(g.k>=0&&g.kept&&fast>1.9&&Math.hypot(...g.v)){const n=nameOf(parts()[g.k]);parts().splice(g.k,1);S.sel=-1;S.v++;saveState();panel();say(`Threw away the ${n.toLowerCase()}`);return}
 if(g.kept){S.v++;saveState();panel(true)}else if(g.k<0&&g.far<4&&S.sel>=0){S.sel=-1;panel(true)}}
const drop=()=>{if(pen){F.n=pen.at;pen=null}grab=null};

/* ---------- each frame ---------- */
function tick_(dt){const s=1-Math.exp(-dt*7);if(S.auto)to.y+=dt*.45;for(const k in cam)cam[k]+=(to[k]-cam[k])*s;
 if(fx.kind){const a=(t-fx.at);if(fx.kind==='scan'){const f=a/1.9;fx.scan=fx.top+(fx.low-fx.top)*f;if(f>1.05){fx.kind='';fx.scan=-9999;report()}}else{const h=H*1.35;fx.go=a<1.5?h*Math.pow(a/1.5,3)+Math.sin(a*60)*Math.max(0,1-a)*2:a<3.1?-h*Math.pow(1-(a-1.5)/1.6,3):0;if(a>3.1){fx.kind='';fx.go=0}}}}
const moving=()=>!!(pen||fx.kind||Math.abs(to.y-cam.y)+Math.abs(to.p-cam.p)+Math.abs(to.z-cam.z)+Math.abs(to.e-cam.e)>.004);
const start=k=>{fx.kind=k;fx.at=t;if(k==='scan'){const y=bits.flat().map(b=>b[0][1]);fx.top=Math.min(0,...y)-20;fx.low=Math.max(0,...y)+20}active=Date.now();wake()};
function report(){const L=parts();if(!L.length)return;const m=L.map(mesh),v=m.reduce((a,t)=>a+Math.abs(volume(t)),0)/1000,Q=m.flat(2),w=Q.length?[0,1,2].map(k=>Math.round(Math.max(...Q.map(q=>q[k]))-Math.min(...Q.map(q=>q[k])))):null;note=`${many(L.length,'part')}${w?`, ${w[0]} mm wide, ${w[1]} deep, ${w[2]} tall. About ${v*1.24<10?(v*1.24).toFixed(1)+' g':v*1.24<1000?Math.round(v*1.24)+' g':(v*1.24/1000).toFixed(1)+' kg'} if printed solid in PLA`:''}`;panel(true);say(note,false)}

/* ---------- the page ---------- */
const lines=[['Draw','Grab'],['Lift it','Make it round','Flatten it'],['Take it apart','Scan it','Launch it','Turntable','Front view'],['Box','Ball','Tube','Cone','Ring']];
function view(){const L=parts(),p=L[S.sel],on=x=>x==='Draw'?S.tool==='draw':x==='Grab'?S.tool==='grab':x==='Turntable'?S.auto:x==='Take it apart'?to.e>.5:false,b=(x,say=x)=>`<button data-a="do" data-id="${esc(say)}"${on(x)?' class="on"':''}>${esc(x==='Take it apart'&&to.e>.5?'Put it back':x)}</button>`;after=()=>{marks=[]};
 return{sig:['b',S.v,st.bi].join(),pts:model(),all:true,html:`<div class="board"></div><header class="top"><div><input id="bname" class="bname" value="${esc(book().name)}" aria-label="Name of this build" autocomplete="off"></div></header>
  <div class="tools">${lines.map((g,i)=>`<div>${g.map(x=>b(x,i===3?'add a '+x:x)).join('')}</div>`).join('')}<div>${`<button data-a="do" data-id="Mirror"${S.mirror?' class="on"':''}>Mirror</button><button data-a="do" data-id="Clean shapes"${S.snap?' class="on"':''}>Clean up shapes</button>`}</div></div>
  <div class="tools far">${st.builds.map((q,i)=>`<button data-a="build" data-id="${i}"${i===st.bi?' class="on"':''}>${esc(q.name)}</button>`).join('')}<div>${b('New build')}${L.length?b('Save for 3D printing'):''}</div></div>
  ${p?`<div class="picked"><p>${esc(nameOf(p))}, ${mm(p)}</p><div class="acts">${['Bigger','Smaller','Thicker','Red','Copy it','Throw it away'].map(x=>b(x)).join('')}</div></div>`:L.length?'':`<p class="picked">Draw anything. Then say or click “Lift it”</p>`}`}}

/* ---------- the words it knows. every button above says one of these ---------- */
const size=(f,m)=>one(p=>{p.s=lim(p.s*f,.1,8)},m),nudge={left:[-60,0,0],right:[60,0,0],up:[0,-60,0],down:[0,60,0],forward:[0,0,60],closer:[0,0,60],back:[0,0,-60],backward:[0,0,-60]};
const RULES=[
 [/^(?:let me |start )?(?:draw|drawing|pen|sketch)(?: mode| something)?$/,()=>{S.tool='draw';panel(true);return'Draw'}],
 [/^(?:let me )?(?:grab|move|hand|hold)(?: mode| things| it)?$/,()=>{S.tool='grab';panel(true);return'Grab a part to move it. Drag beside it to turn everything'}],
 [/^(?:lift|raise|pull|extrude)(?: (?:it|that|this))?(?: (?:up|out))?$|(?:make|turn) (?:it|that|this) (?:into )?(?:a )?(?:3 ?d|three ?d)/,()=>{solid();return one(p=>{if(p.m==='lift')p.h*=1.4;else{p.m='lift';p.h=p.h||lim(Math.min(...dims({...p,m:'flat'}).filter(v=>v>1).concat(90))/p.s*.7,24,110);delete p.ax}},p=>`${nameOf(p)}`)}],
 [/round|revolve|\blathe\b|spin (?:it|that) into/,()=>{solid();return one(p=>{if(p.k!=='Text')p.m='round'},p=>`Now it is ${/^[aeiou]/i.test(nameOf(p))?'an':'a'} ${nameOf(p).toLowerCase()}`)}],
 [/^(?:flatten|flat)\b/,()=>one(p=>{p.m='flat';delete p.ax},'Flat again')],
 [/explode|(?:take|break|pull|blow) (?:it |that |this |everything )?(?:apart|up)|show (?:me )?(?:the )?(?:inside|parts)/,()=>{const on=to.e<.5;to.e=on?1:0;if(on)solid();panel(true);return on?'Taken apart':'Back together'}],
 [/put (?:it|everything|that) back|together|assemble|^close it/,()=>{to.e=0;panel(true);return'Back together'}],
 [/^(?:scan|measure|analy[sz]e|how (?:big|heavy|much))/,()=>{if(!parts().length)return'Nothing to scan yet';solid();start('scan');return'Scanning'}],
 [/^(?:launch|fly|lift ?off|blast off|take off|fire)/,()=>{if(!parts().length)return'Nothing to launch yet';start('launch');return'Launching'}],
 [/^(?:turntable|spin|rotate|keep (?:turning|spinning))(?: (?:it|that|this|around))*$/,()=>{S.auto=!S.auto;if(S.auto)solid();panel(true);return S.auto?'Turning':'Stopped'}],
 [/^(?:stop|freeze|hold still)(?: (?:it|turning|spinning))?$/,()=>{S.auto=false;to.y=cam.y;panel(true);return'Stopped'}],
 [/^(?:turn|rotate|spin|look)(?: (?:it|that))? (?:to the )?(left|right|up|down)/,m=>{const d=m[1];if(d==='left')to.y-=.7;if(d==='right')to.y+=.7;if(d==='up')to.p=lim(to.p+.5,-1.5,1.5);if(d==='down')to.p=lim(to.p-.5,-1.5,1.5);wake();return`Turned ${d}`}],
 [/^(?:show (?:me )?)?(?:the |from the )?(front|side|top|back|corner)(?: view)?$/,m=>{turnTo(...{front:[0,0],side:[PI/2,0],top:[0,1.5],back:[PI,0],corner:[-.62,.38]}[m[1]]);S.auto=false;panel(true);return`${m[1][0].toUpperCase()+m[1].slice(1)} view`}],
 [/zoom in|^closer|come closer/,()=>{to.z=lim(to.z*1.35,.3,4);wake();return'Closer'}],[/zoom out|further|farther|^back up/,()=>{to.z=lim(to.z/1.35,.3,4);wake();return'Further away'}],[/^(?:reset|recenter|fit)(?: (?:the )?view)?$/,()=>{turnTo(0,0,1);to.e=0;panel(true);return'Front view'}],
 [/(?:make|set) (?:it|that|this) (\d+(?:\.\d+)?) ?(mm|millimet\w+|cm|centimet\w+)?(?: (wide|across|tall|high|long|deep|thick))?/,m=>{const v=+m[1]*(/^c/.test(m[2]||'')?10:1),k=/tall|high|long/.test(m[3]||'')?1:/deep|thick/.test(m[3]||'')?2:0;return one(p=>{const d=dims(p)[k];if(k===2&&p.m==='lift')p.h=v/p.s;else if(d>.5)p.s=lim(p.s*v/d,.02,20)},p=>`${nameOf(p)}, ${mm(p)}`)}],
 [/bigger|larger|^double|scale up|grow/,m=>size(/double/.test(m.input)?2:1.25,'Bigger')],[/smaller|^half|scale down|shrink/,m=>size(/half/.test(m.input)?.5:.8,'Smaller')],
 [/thicker|deeper|taller|longer/,()=>{solid();return one(p=>{if(p.m==='lift')p.h*=1.35;else if(p.m==='round')p.P=p.P.map(q=>[q[0],q[1]*1.25]);else{p.m='lift';p.h=40}},'Thicker')}],[/thinner|shallower|shorter/,()=>one(p=>{if(p.m==='lift')p.h/=1.35;else p.P=p.P.map(q=>[q[0],q[1]/1.25])},'Thinner')],
 [/^(?:make (?:it|that) |paint (?:it|that) )?(red|dark|light|normal|plain)$/,m=>one(p=>{p.v=m[1]==='red'?(p.v===2?1:2):m[1]==='light'?.55:1},m[1]==='red'?'Colour changed':'Changed')],
 [/^(?:move|push|slide|nudge) (?:it |that |this )?(?:to the )?(left|right|up|down|forward|closer|back|backward)/,m=>one(p=>{p.o=p.o.map((v,i)=>v+nudge[m[1]][i])},`Moved ${m[1]}`)],
 [/^(?:copy|duplicate|clone|another)/,()=>one(p=>{parts().push({...JSON.parse(JSON.stringify(p)),o:[p.o[0]+dims(p)[0]+24,p.o[1],p.o[2]]});S.sel=parts().length-1},'Copied')],
 [/^(?:clear|erase|delete|wipe|remove) (?:everything|all|the board|it all)|^start over/,()=>edit(L=>{L.length=0;S.sel=-1;to.e=0},'Cleared')],
 [/throw (?:it|that|this) away|^(?:delete|remove|trash|erase)(?: (?:it|that|this))?$|get rid of/,()=>{const p=goal();if(!p)return'Nothing to throw away';return edit(L=>{L.splice(L.indexOf(p),1);S.sel=-1},`Threw away the ${nameOf(p).toLowerCase()}`)}],
 [/^(?:select |pick )?(?:the )?(next|previous|last|first)(?: (?:part|one|piece))?$/,m=>{const n=parts().length;if(!n)return'Nothing here yet';return again(m[1]==='first'?0:m[1]==='last'?n-1:((S.sel<0?m[1]==='next'?-1:0:S.sel)+(m[1]==='next'?1:-1)+n)%n)}],
 [/^(?:select |pick |grab )(?:the )?(box|ball|tube|cone|ring|circle|square|triangle|line|sketch|stroke|prism|egg)$/,m=>{const i=parts().findIndex(p=>nameOf(p).toLowerCase()===m[1]);return i<0?`There is no ${m[1]}`:again(i)}],[/^(?:select nothing|deselect|let go|unselect)/,()=>{again(-1);return'Let go'}],
 [/mirror/,()=>{S.mirror=!S.mirror;S.tool='draw';panel(true);return S.mirror?'Mirror on. Draw one half beside the middle':'Mirror off'}],
 [/clean(?: up)? shapes|free ?hand|snap/,()=>{S.snap=!S.snap;panel(true);return S.snap?'Rough shapes will be cleaned up':'Lines stay exactly as you draw them'}],
 [/^(?:write|type|spell)(?: out)? (.+)/,m=>{const x=m[1].slice(0,40).replace(/^./,c=>c.toUpperCase()),w=words(x,0,0,820,240,120,1500,true).pts,[a,b,c,d]=box(w);return edit(()=>put({k:'Text',t:x,c:0,P:w.map(q=>[+(q[0]-(a+c)/2).toFixed(1),+(q[1]-(b+d)/2).toFixed(1)])}),`Wrote ${x}`)}],
 [/^(?:save (?:it |this )?as|call (?:it|this)|name (?:it|this)|rename (?:it|this)(?: to)?) (.+)/,m=>{const x=m[1].replace(/^./,c=>c.toUpperCase()).slice(0,40);keep();book().name=x;saveState();panel(true);return`Saved as ${x}`}],
 [/(?:3 ?d|three ?d)[ -]?print|^print|\bexport\b|\bstl\b/,()=>{if(!parts().some(p=>mesh(p).length))return'Draw a shape first';const x=stl(),f=book().name.replace(/[^\w\u4e00-\u9fff -]/g,'').trim()||'build';if(mac)mac.postMessage({export:x,filename:f+'.stl'});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x]));a.download=f+'.stl';a.click()}return parts().some(p=>p.k==='Text')?'Words are left out of the file. Choose where to save it':'Choose where to save the file'}],
 [/^(?:new|start a new|blank)(?: build| one| board| page)?$/,()=>{keep();st.builds.push({name:`Build ${st.builds.length+1}`,parts:[]});st.bi=st.builds.length-1;S.sel=-1;S.v++;to.e=0;turnTo(0,0,1);saveState();panel();return'A clean board'}],
 [/^(?:delete|remove) (?:this|the) build$/,()=>{keep();st.builds.splice(st.bi,1);st.bi=0;S.sel=-1;S.v++;book();saveState();panel();return'Build removed'}],
 [/^(?:open|load|bring back|show me) (?:the |my )?(.+)$/,m=>{const i=st.builds.findIndex(b=>b.name.toLowerCase()===m[1].trim());return i<0?null:open(i)}],
 [/^(?:add |make |draw |give me |create |build )?(?:me )?(?:a |an |another )?(?:big |small )?(box|cube|ball|sphere|tube|cylinder|cone|ring|donut|doughnut|torus)(?: please)?$/,m=>{const k={cube:'Box',sphere:'Ball',cylinder:'Tube',donut:'Ring',doughnut:'Ring',torus:'Ring'}[m[1]]||m[1][0].toUpperCase()+m[1].slice(1),r=add(k);if(/\bbig\b/.test(m.input)||/\bsmall\b/.test(m.input)){goal();const p=parts().at(-1);p.s=/\bbig\b/.test(m.input)?1.6:.6;S.v++;saveState();panel()}return r}]];
RULES.push([/^(?:add |make |draw |give me )?(?:me )?(?:a |an |another )?(circle|square|rectangle|triangle|line)$/,m=>{const k={circle:['Circle',oval(80,80)],square:['Square',rect(75,75)],rectangle:['Square',rect(110,65)],triangle:['Triangle',[[0,-85],[90,70],[-90,70]]],line:['Line',[[-110,0],[110,0]]]}[m[1]],n=parts().length;return edit(()=>put({k:k[0],P:k[1],c:m[1]==='line'?0:1,o:[lim(n?Math.ceil(n/2)*190*(n%2?1:-1):0,-420,420),0,0]}),`Drew a ${m[1]}`)}]);
const open=i=>{st.bi=i;S.sel=-1;S.v++;to.e=0;saveState();panel();return book().name};
const order=q=>{for(const [r,f] of RULES){const m=r.exec(q);if(m){if(/^\^\(\?:open/.test(r.source)&&!st.builds?.some(b=>b.name.toLowerCase()===m[1].trim()))continue;return()=>f(m)}}return null};
const gone=()=>{drop();S.auto=false;fx.kind='';fx.go=0;fx.scan=-9999};
return{S,cam,to,fx,un,see,view,down,move,up,drop,hit,order,open,tick:tick_,moving,gone,ctr,Z,parts,book,mesh,volume,stl,clean,dims,nameOf,bump:()=>{S.v++;S.sel=-1},drawing:()=>!!pen,holding:()=>!!grab,body(){const L=parts();if(!L.length)return null;const G=L.map(dots),n=G.reduce((a,g)=>a+g.length,0),o=[];let m=1;L.forEach((p,i)=>G[i].forEach((q,j)=>{if((j*.618034)%1>820/n)return;const w=place3(p,q);m=Math.max(m,Math.hypot(...w));o.push([...w,p.v===2?2:.45+q[3]*.5,1])}));return o.map(q=>[q[0]/m*1.05,q[1]/m*1.05,q[2]/m*1.05,q[3],q[4]])}}
})();
