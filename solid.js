/* Shapes made of triangles: models from a file, words with thickness, and one shape cut out of another.
   Everything here is in the board's own directions: x right, y down, z towards you, 1 unit = 1 mm, with the middle of the shape at 0. */
const SOLID=(()=>{
const store=new Map(),asked=new Map(),MAX=60000;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
const bounds=T=>{const A=[1e9,1e9,1e9],B=[-1e9,-1e9,-1e9];for(const f of T)for(const q of f)for(let i=0;i<3;i++){if(q[i]<A[i])A[i]=q[i];if(q[i]>B[i])B[i]=q[i]}return[A,B]};
const volume=T=>{let s=0;for(const [a,b,c] of T)s+=dot(a,cross(b,c));return s/6};
// put the middle at 0. returns the size and where the middle was
function centre(T){const [A,B]=bounds(T),c=A.map((v,i)=>(v+B[i])/2);return{T:T.map(f=>f.map(q=>sub(q,c))),b:B.map((v,i)=>v-A[i]),c}}

/* ---------- files ---------- */
// printer files have z up and y away from you
const inn=(x,y,z)=>[x,-z,-y];
function parse(buf,name=''){const T=[],D=new DataView(buf),n=buf.byteLength>=84?D.getUint32(80,true):0;
 if(!/\.obj$/i.test(name)&&n&&buf.byteLength>=84+n*50&&buf.byteLength<84+n*50+512){if(n>MAX)throw'big';for(let i=0,o=96;i<n;i++,o+=50){const f=[];for(let k=0;k<3;k++)f.push(inn(D.getFloat32(o+k*12,true),D.getFloat32(o+k*12+4,true),D.getFloat32(o+k*12+8,true)));T.push(f)}}
 else{const x=new TextDecoder().decode(buf);if(/\.obj$/i.test(name)||/^\s*v\s/m.test(x)&&/^\s*f\s/m.test(x)){const V=[];for(const l of x.split('\n')){const w=l.trim().split(/\s+/);if(w[0]==='v')V.push(inn(+w[1],+w[2],+w[3]));else if(w[0]==='f'){const F=w.slice(1).map(q=>{const i=parseInt(q);return V[i<0?V.length+i:i-1]});for(let i=1;i<F.length-1;i++)T.push([F[0],F[i],F[i+1]]);if(T.length>MAX)throw'big'}}}
  else{const R=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;let m,f=[];while(m=R.exec(x)){f.push(inn(+m[1],+m[2],+m[3]));if(f.length===3){T.push(f);f=[]}if(T.length>MAX)throw'big'}}}
 const ok=T.filter(f=>f.every(q=>q&&q.every(Number.isFinite)));if(ok.length<4)throw'empty';return ok}
function write(T){const b=new ArrayBuffer(84+T.length*50),D=new DataView(b);D.setUint32(80,T.length,true);T.forEach((f,i)=>f.forEach((q,k)=>{const o=84+i*50+12+k*12;D.setFloat32(o,q[0],true);D.setFloat32(o+4,-q[2],true);D.setFloat32(o+8,-q[1],true)}));return b}
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const id=k=>`${k}-${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;
// a shape is kept as a small file next to the state, and in memory while the app is open
function keep_(T,kind='shape'){const g=centre(T),src=id(kind)+'.stl';store.set(src,{T:g.T,b:g.b});mac?.postMessage({media:src,b64:b64(write(g.T))});return{src,b:g.b.map(v=>+v.toFixed(3)),c:g.c}}
const get=src=>store.get(src)||null;
function load(src){if(store.has(src))return Promise.resolve(store.get(src));if(!asked.has(src))asked.set(src,fetch('/data/media/'+src).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>{const g=centre(parse(b,src)),o={T:g.T,b:g.b};store.set(src,o);return o}).catch(()=>{asked.delete(src);return null}));return asked.get(src)}

/* ---------- triangles to dots: bright along the sharp edges, faint on the faces ---------- */
function dots(g){if(g.D)return g.D;const T=g.T,o=[],E=new Map(),K=q=>Math.round(q[0]*40)+','+Math.round(q[1]*40)+','+Math.round(q[2]*40);let all=0;
 const N=T.map(([a,b,c])=>{const n=cross(sub(b,a),sub(c,a)),l=len(n)||1;all+=l/2;return n.map(v=>v/l)});
 T.forEach((f,i)=>{for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],x=K(a),y=K(b);if(x===y)continue;const key=x<y?x+'|'+y:y+'|'+x,e=E.get(key);if(e){if(dot(N[e.n],N[i])<.86)e.s=1;e.c++}else E.set(key,{a,b,n:i,c:1,s:0})}});
 const S=[...E.values()].filter(e=>e.s||e.c===1),L=S.reduce((s,e)=>s+len(sub(e.b,e.a)),0),n=Math.max(30,Math.min(1100,L/1.1)),step=L/n||1;let d=0;for(const e of S){const v=sub(e.b,e.a),l=len(v);while(d<l){o.push([e.a[0]+v[0]*d/l,e.a[1]+v[1]*d/l,e.a[2]+v[2]*d/l,.95]);d+=step}d-=l}
 const m=Math.max(16,Math.min(700,all/14));let s=0,want=all/m/2;T.forEach((f,i)=>{const [a,b,c]=f,w=len(cross(sub(b,a),sub(c,a)))/2;while(want<s+w){let u=(o.length*.754878)%1,v=(o.length*.569840)%1;if(u+v>1){u=1-u;v=1-v}o.push([0,1,2].map(k=>a[k]+(b[k]-a[k])*u+(c[k]-a[k])*v).concat(.4));want+=all/m}s+=w});return g.D=o}

/* ---------- cutting: space is split again and again by the faces of one shape, then the other is sorted into inside and outside ---------- */
const EPS=1e-3;
const poly=v=>{let n=cross(sub(v[1],v[0]),sub(v[2],v[0]));const l=len(n);if(l<1e-7)return null;n=n.map(q=>q/l);return{v,n,w:dot(n,v[0])}},flip=p=>({v:[...p.v].reverse(),n:p.n.map(q=>-q),w:-p.w});
function split(P,p,cf,cb,f,b){let kind=0;const S=p.v.map(q=>{const d=dot(P.n,q)-P.w,s=d<-EPS?2:d>EPS?1:0;kind|=s;return s});if(kind===0)(dot(P.n,p.n)>0?cf:cb).push(p);else if(kind===1)f.push(p);else if(kind===2)b.push(p);else{const F=[],B=[];for(let i=0;i<p.v.length;i++){const j=(i+1)%p.v.length,a=p.v[i],c=p.v[j];if(S[i]!==2)F.push(a);if(S[i]!==1)B.push(a);if((S[i]|S[j])===3){const u=(P.w-dot(P.n,a))/dot(P.n,sub(c,a)),q=a.map((v,k)=>v+(c[k]-v)*u);F.push(q);B.push(q)}}if(F.length>2)f.push({...p,v:F});if(B.length>2)b.push({...p,v:B})}}
class Tree{constructor(L){this.P=null;this.f=this.b=null;this.L=[];if(L)this.add(L)}
 add(L){const W=[[this,L]];while(W.length){const [n,l]=W.pop();if(!l.length)continue;if(!n.P){let best=1e9;for(let i=0;i<Math.min(6,l.length);i++){const c=l[(i*7919+l.length*31)%l.length];let f=0,b=0;for(let j=0;j<l.length;j+=Math.max(1,l.length/40|0)){const d=dot(c.n,l[j].v[0])-c.w;d>EPS?f++:d<-EPS&&b++}const s=Math.abs(f-b);if(s<best){best=s;n.P={n:c.n,w:c.w}}}}
   const f=[],b=[];for(const p of l)split(n.P,p,n.L,n.L,f,b);if(f.length){n.f||=new Tree;W.push([n.f,f])}if(b.length){n.b||=new Tree;W.push([n.b,b])}}return this}
 nodes(){const o=[],W=[this];while(W.length){const n=W.pop();o.push(n);n.f&&W.push(n.f);n.b&&W.push(n.b)}return o}
 turn(){for(const n of this.nodes()){n.L=n.L.map(flip);if(n.P)n.P={n:n.P.n.map(q=>-q),w:-n.P.w};[n.f,n.b]=[n.b,n.f]}return this}
 keep(L){const o=[],W=[[this,L]];while(W.length){const [n,l]=W.pop();if(!n.P){o.push(...l);continue}const f=[],b=[];for(const p of l)split(n.P,p,f,b,f,b);if(f.length)n.f?W.push([n.f,f]):o.push(...f);if(b.length&&n.b)W.push([n.b,b])}return o}
 clip(t){for(const n of this.nodes())n.L=t.keep(n.L);return this}
 all(){return this.nodes().flatMap(n=>n.L)}}
const out=T=>volume(T)<0?T.map(f=>[f[0],f[2],f[1]]):T,tree=T=>new Tree(out(T).map(poly).filter(Boolean));
const less=(A,B)=>{const a=tree(A).turn(),b=tree(B);a.clip(b);b.clip(a).turn().clip(a).turn();return heal(a.add(b.all()).turn().all())},
 both=(A,B)=>{const a=tree(A).turn(),b=tree(B);b.clip(a);b.turn();a.clip(b);b.clip(a);return heal(a.add(b.all()).turn().all())},
 plus_=(A,B)=>{const a=tree(A),b=tree(B);a.clip(b);b.clip(a).turn().clip(a).turn();return heal(a.add(b.all()).all())};
// a cut leaves corners halfway along a neighbour's edge. give the neighbour that corner too, so a printer sees one closed skin
function heal(L){const M=new Map(),V=[],q3=q=>Math.round(q[0]*250)+','+Math.round(q[1]*250)+','+Math.round(q[2]*250),weld=q=>{const k=q3(q);let i=M.get(k);if(i===undefined){M.set(k,i=V.length);V.push(q)}return i};
 const P=L.map(p=>p.v.map(weld).filter((q,i,a)=>q!==a[(i+1)%a.length])).filter(p=>p.length>2),G=new Map(),[A,B]=bounds([V.length?V:[[0,0,0]]]),g=Math.max(1,Math.max(...B.map((v,i)=>v-A[i]))/24),c=q=>q.map((v,i)=>Math.floor((v-A[i])/g));V.forEach((q,i)=>{const k=c(q).join();G.has(k)?G.get(k).push(i):G.set(k,[i])});const T=[];
 for(const p of P){const o=[];let more=false;for(let i=0;i<p.length;i++){const a=V[p[i]],b=V[p[(i+1)%p.length]],d=sub(b,a),l=len(d),lo=c(a.map((v,k)=>Math.min(v,b[k])-.01)),hi=c(a.map((v,k)=>Math.max(v,b[k])+.01)),on=[];o.push(p[i]);for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(const k of G.get(x+','+y+','+z)||[]){if(k===p[i]||k===p[(i+1)%p.length])continue;const e=sub(V[k],a),u=dot(e,d)/(l*l);if(u>0&&u<1&&len(sub(e,d.map(v=>v*u)))<.006)on.push([u,k])}if(on.length){more=true;on.sort((a,b)=>a[0]-b[0]);o.push(...on.map(q=>q[1]))}}
  if(!more)for(let i=1;i<o.length-1;i++)T.push([V[o[0]],V[o[i]],V[o[i+1]]]);else{const m=[0,1,2].map(k=>o.reduce((s,i)=>s+V[i][k],0)/o.length);for(let i=0;i<o.length;i++)T.push([m,V[o[i]],V[o[(i+1)%o.length]]])}}return T.filter(f=>f[0]!==f[1]&&f[1]!==f[2]&&f[0]!==f[2])}

/* ---------- words with thickness, lying on the floor so you read them from above ---------- */
function text(x,tall=40,thick=10){const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),px=120,f=`700 ${px}px -apple-system,BlinkMacSystemFont,"Helvetica Neue","PingFang TC",sans-serif`;g.font=f;const w=c.width=Math.min(3000,Math.ceil(g.measureText(x).width)+12),h=c.height=Math.ceil(px*1.5);g.font=f;g.textBaseline='alphabetic';g.fillText(x,6,px*1.12);
 const d=g.getImageData(0,0,w,h).data,on=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>127,next=new Map(),put=(a,b,p,q)=>{const k=a+','+b;next.has(k)?next.get(k).push([p,q]):next.set(k,[[p,q]])};
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(on(i,j)){if(!on(i,j-1))put(i,j,i+1,j);if(!on(i+1,j))put(i+1,j,i+1,j+1);if(!on(i,j+1))put(i+1,j+1,i,j+1);if(!on(i-1,j))put(i,j+1,i,j)}
 const L=[];while(next.size){const [k]=next.keys(),P=[];let q=k.split(',').map(Number),v=null;for(;;){const key=q+'',n=next.get(key);if(!n)break;let i=0;if(n.length>1&&v)i=Math.max(0,n.findIndex(r=>(r[0]-q[0])*v[1]-(r[1]-q[1])*v[0]>0));const r=n.splice(i,1)[0];if(!n.length)next.delete(key);P.push(q);v=[r[0]-q[0],r[1]-q[1]];q=r}if(P.length>9)L.push(P)}
 const near=(P,e)=>{const k=P.length>>1;return[...WS.rdp(P.slice(0,k+1),e).slice(0,-1),...WS.rdp([...P.slice(k),P[0]],e).slice(0,-1)]},R=L.map(P=>near(WS.soft(P,true),.55)).filter(P=>P.length>2&&Math.abs(WS.area(P))>6),O=R.filter(P=>WS.area(P)>0).map(P=>({P,H:[]})),T=[];
 for(const P of R)if(WS.area(P)<0){const o=O.filter(o=>WS.inside(o.P,...P[0])).sort((a,b)=>WS.area(a.P)-WS.area(b.P))[0];o?.H.push(P)}
 const s=tall/(px*.72),t=thick/2;for(const {P,H} of O){const side=[P,...H];let F=P;for(const Q of H.sort((a,b)=>Math.min(...a.map(q=>q[0]))-Math.min(...b.map(q=>q[0])))){let m=1e9,a=0,b=0;F.forEach((p,i)=>Q.forEach((q,j)=>{const e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<m){m=e;a=i;b=j}}));F=[...F.slice(0,a+1),...Q.slice(b),...Q.slice(0,b+1),...F.slice(a)]}
  const v=(q,y)=>[q[0]*s,y,q[1]*s];for(const [a,b,c] of WS.ears(F).map(f=>f.map(i=>F[i])))T.push([v(a,-t),v(b,-t),v(c,-t)],[v(a,t),v(c,t),v(b,t)]);for(const Q of side)Q.forEach((a,i)=>{const b=Q[(i+1)%Q.length];T.push([v(a,-t),v(a,t),v(b,-t)],[v(b,-t),v(a,t),v(b,t)])})}
 return T.length?out(T):null}
return{parse,write,keep:keep_,get,load,dots,less,both,plus:plus_,text,volume,bounds,centre,out,b64,id,store}
})();
