/* Sculpts the people in real/ and writes real/body.bin. Run once with: node tools/body.mjs
   A body is a list of muscles, each a soft solid. They are melted together, turned into triangles, and given bones, shade and a muscle name. */
import fs from 'node:fs';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*h*k/6},smax=(a,b,k)=>-smin(-a,-b,k);
// a limb that narrows, with a belly in the middle
const cone=(x,y,z,a,b,ra,rb,m=0,at=.5)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],u=x-a[0],v=y-a[1],w=z-a[2],h=lim((u*X+v*Y+w*Z)/(X*X+Y*Y+Z*Z),0,1),q=h<at?h/at*.5:.5+(h-at)/(1-at)*.5;return Math.hypot(u-X*h,v-Y*h,w-Z*h)-(ra+(rb-ra)*h+m*Math.sin(Math.PI*q)**1.4)};
// an egg. t turns it around x, s around z
const egg=(x,y,z,c,r,t=0,s=0)=>{x-=c[0];y-=c[1];z-=c[2];if(t){const C=Math.cos(t),S=Math.sin(t);[y,z]=[y*C+z*S,z*C-y*S]}if(s){const C=Math.cos(s),S=Math.sin(s);[x,y]=[x*C+y*S,y*C-x*S]}const a=Math.hypot(x/r[0],y/r[1],z/r[2]),b=Math.hypot(x/r[0]/r[0],y/r[1]/r[1],z/r[2]/r[2]);return b<1e-6?-Math.min(...r):a*(a-1)/b};
const hs=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)},vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;const s=t=>t*t*(3-2*t),a=s(x),b=s(y),c=s(z),L=mix;return L(L(L(hs(i,j,k),hs(i+1,j,k),a),L(hs(i,j+1,k),hs(i+1,j+1,k),a),b),L(L(hs(i,j,k+1),hs(i+1,j,k+1),a),L(hs(i,j+1,k+1),hs(i+1,j+1,k+1),a),b),c)};

/* ---------- bones ---------- */
const S_=[.187,1.468,-.018],E_=[.409,1.281,-.024],W_=[.609,1.113,.004];
export const HOME=[[0,.96,0],[0,1.16,0],[0,1.50,-.022],[-S_[0],S_[1],S_[2]],[-E_[0],E_[1],E_[2]],S_,E_,[-.093,.92,0],[-.101,.50,.004],[.093,.92,0],[.101,.50,.004],[-.103,.09,-.018],[.103,.09,-.018]];
const TIP=[[0,1.16,0],[0,1.46,-.012],[0,1.72,.005],[-E_[0],E_[1],E_[2]],[-W_[0],W_[1],W_[2]],E_,W_,[-.101,.50,.004],[-.103,.09,-.018],[.101,.50,.004],[.103,.09,-.018],[-.108,.03,.12],[.108,.03,.12]];
/* ---------- muscles. [bone, group, melt, solid]. x is always positive: the other side is a mirror ---------- */
const G={none:0,chest:1,shoulders:2,arms:3,core:4,back:5,glutes:6,quads:7,hams:8,calves:9};
const M=[],add=(bone,g,k,f)=>M.push({bone,g:G[g],k,f}),al=(t,o=0,up=0)=>{const a=t<1?S_:E_,b=t<1?E_:W_,h=t<1?t:t-1;return[mix(a[0],b[0],h)+up*.64,mix(a[1],b[1],h)+up*.77,mix(a[2],b[2],h)+o]};
const C=(bone,g,k,...a)=>add(bone,g,k,(x,y,z)=>cone(x,y,z,...a)),O=(bone,g,k,...a)=>add(bone,g,k,(x,y,z)=>egg(x,y,z,...a));
// trunk
O(0,'none',.03,[0,.965,-.004],[.150,.095,.098]);O(0,'core',.04,[0,1.09,.002],[.130,.15,.090]);O(1,'none',.04,[0,1.305,-.010],[.146,.205,.110]);
C(1,'none',.035,[0,1.445,-.022],[.150,1.455,-.022],.066,.052);
O(1,'chest',.034,[.074,1.376,.058],[.098,.070,.043],-.20,.14);C(1,'chest',.02,[.07,1.415,.055],[.165,1.445,.018],.030,.030);
C(1,'back',.03,[.142,1.395,-.050],[.088,1.10,-.045],.030,.022,.034,.35);O(1,'back',.026,[.080,1.395,-.080],[.080,.090,.044],.1,.3);C(1,'back',.022,[.034,1.36,-.100],[.031,1.00,-.074],.021,.024,.010);
C(2,'back',.026,[.022,1.585,-.040],[.140,1.488,-.030],.028,.030,.008);C(1,'back',.03,[.0,1.50,-.055],[.02,1.34,-.098],.036,.020);
for(const [y,r] of[[1.243,.030],[1.181,.031],[1.117,.032]])O(y>1.2?1:0,'core',.017,[.0330,y,.0800-(1.24-y)*.02],[.034,r,.0165]);O(0,'core',.016,[.031,1.035,.076],[.036,.060,.022],.1);O(0,'core',.045,[.098,1.085,.010],[.040,.090,.064],0,-.05);for(let i=0;i<4;i++)C(1,'core',.020,[.114-.004*i,1.292-i*.034,.034],[.086,1.262-i*.034,.062],.011,.008);
O(0,'glutes',.022,[.076,.930,-.062],[.080,.086,.066],.15);C(0,'glutes',.03,[.135,1.01,-.012],[.140,.89,-.01],.030,.030,.010);
// neck and head
C(2,'none',.02,[0,1.470,-.034],[0,1.640,-.016],.055,.051);C(2,'none',.012,[.056,1.650,-.022],[.014,1.492,.028],.012,.009,.002);C(2,'none',.012,[0,1.60,.03],[0,1.52,.026],.022,.018);C(1,'none',.012,[.014,1.487,.040],[.150,1.497,.004],.0095,.012);
const HD=(k,f)=>add(2,'none',k,f);
HD(.03,(x,y,z)=>egg(x,y,z,[0,1.752,-.020],[.0755,.088,.0965]));HD(.03,(x,y,z)=>egg(x,y,z,[0,1.700,.022],[.0635,.092,.066]));
HD(.022,(x,y,z)=>cone(x,y,z,[.0500,1.664,-.004],[.023,1.617,.055],.0175,.0165));HD(.016,(x,y,z)=>egg(x,y,z,[0,1.6165,.071],[.023,.0155,.0170]));
HD(.02,(x,y,z)=>egg(x,y,z,[.0385,1.688,.050],[.020,.016,.0200],0,-.3));HD(.012,(x,y,z)=>cone(x,y,z,[.008,1.7265,.0855],[.043,1.7275,.0655],.0085,.0075));HD(.03,(x,y,z)=>egg(x,y,z,[0,1.765,.048],[.050,.036,.036]));
// arms
O(5,'shoulders',.026,[.205,1.450,-.018],[.052,.060,.056],0,.7);C(5,'shoulders',.016,[.184,1.474,.012],al(.52,.004,.018),.032,.012,.020,.4);C(5,'shoulders',.016,[.184,1.472,-.040],al(.50,-.010,.016),.030,.012,.016,.4);C(5,'shoulders',.014,[.186,1.484,-.016],al(.55,-.002,.028),.028,.010,.016,.42);
C(5,'arms',.03,S_,E_,.040,.0315);C(5,'arms',.014,al(.22,.020,.004),al(.95,.018,.002),.020,.013,.0165,.6);C(5,'arms',.016,al(.16,-.022,-.012),al(.86,-.017,-.004),.022,.016,.0165,.42);C(5,'arms',.016,al(.30,-.016,.012),al(.80,-.018,.008),.017,.012,.012,.4);
C(6,'arms',.02,E_,W_,.0315,.0200,.004,.3);C(6,'arms',.016,al(.93,.008,.018),al(1.62,.012,.006),.017,.012,.013,.42);C(6,'arms',.016,al(1.02,-.004,-.014),al(1.70,.002,-.006),.020,.012,.011,.35);C(6,'none',.012,al(1.72,0,.0075),al(1.99,0,.0085),.0180,.0172);C(6,'none',.012,al(1.72,0,-.0085),al(1.99,0,-.0090),.0175,.0172);O(5,'none',.012,al(1,-.026),[.016,.016,.014]);
// legs
C(9,'none',.03,HOME[9],HOME[10],.074,.046,.006,.3);C(9,'quads',.018,[.094,.855,.036],[.101,.555,.036],.036,.018,.022,.45);C(9,'quads',.02,[.138,.840,.004],[.128,.560,.020],.030,.016,.022,.45);O(9,'quads',.014,[.0745,.590,.026],[.027,.055,.031],.05,.10);C(9,'quads',.03,[.045,.850,.000],[.080,.62,-.004],.040,.026,.012,.35);
C(9,'hams',.016,[.075,.860,-.040],[.080,.545,-.028],.032,.013,.024,.5);C(9,'hams',.016,[.118,.850,-.036],[.126,.545,-.022],.030,.012,.022,.5);
O(9,'none',.014,[.101,.508,.034],[.026,.030,.020]);C(10,'none',.02,[.101,.535,.004],[.101,.47,.002],.043,.041);C(10,'none',.02,[.101,.47,.002],[.103,.095,-.018],.038,.0265);C(10,'none',.012,[.098,.46,.024],[.100,.16,.008],.018,.014);
O(10,'calves',.016,[.0795,.372,-.034],[.031,.092,.035],.06,.05);O(10,'calves',.016,[.1215,.385,-.030],[.028,.086,.032],.06,-.05);C(10,'calves',.02,[.102,.33,-.030],[.103,.10,-.046],.026,.0095);O(10,'calves',.02,[.128,.36,.010],[.020,.10,.022]);O(10,'none',.01,[.1290,.098,-.018],[.011,.016,.013]);O(10,'none',.01,[.0775,.105,-.012],[.011,.016,.013]);
// feet
C(12,'none',.02,[.103,.052,-.052],[.103,.055,.03],.034,.036);C(12,'none',.02,[.102,.058,.02],[.109,.026,.125],.033,.021);C(12,'none',.02,[.120,.026,.05],[.128,.022,.115],.024,.018);O(12,'none',.012,[.100,.022,.150],[.017,.016,.030]);O(12,'none',.012,[.127,.020,.143],[.016,.013,.026]);
/* ---------- finer things on the face, cut in or put on after everything has melted ---------- */
function face(d,x,y,z){if(y<1.56||y>1.86)return d;
 d=smax(d,-egg(x,y,z,[.0320,1.7105,.0960],[.0195,.0112,.0155],0,-.06),.012);d=smax(d,-egg(x,y,z,[.080,1.735,.052],[.015,.030,.030]),.03);d=smax(d,-egg(x,y,z,[.043,1.658,.090],[.015,.020,.012]),.025);
 // eyeball under its lids
 d=smin(d,egg(x,y,z,[.0315,1.7105,.0700],[.0148,.0135,.0135]),.004);
 // nose
 d=smin(d,cone(x,y,z,[0,1.7215,.0800],[0,1.6835,.1000],.0070,.0085),.012);d=smin(d,egg(x,y,z,[0,1.6795,.1010],[.0098,.0088,.0100]),.010);d=smin(d,egg(x,y,z,[.0120,1.6765,.0900],[.0070,.0068,.0092]),.007);d=smax(d,-egg(x,y,z,[.0062,1.6690,.0985],[.0036,.0040,.0060]),.003);
 // the lips, the line between them, and the dent under the nose
 d=smin(d,cone(x,y,z,[0,1.6474,.0820],[.0195,1.6442,.0720],.0052,.0032),.006);d=smin(d,cone(x,y,z,[0,1.6386,.0815],[.0165,1.6412,.0725],.0060,.0036),.006);d=smax(d,-cone(x,y,z,[0,1.6432,.0920],[.0235,1.6432,.0775],.0014,.0010),.003);d=smax(d,-cone(x,y,z,[0,1.668,.0970],[0,1.654,.0935],.0022,.0026),.005);d=smax(d,-egg(x,y,z,[0,1.6275,.0890],[.018,.0045,.0050]),.014);
 // ears
 const e=smax(egg(x,y,z,[.0745,1.7050,-.0140],[.0075,.0265,.0160],.20,-.14),-egg(x,y,z,[.0822,1.7080,-.0110],[.0058,.0165,.0095],.20,-.14),.006);return smin(d,e,.013)}
const REACH=.16;
const skin=(x,y,z)=>{x=Math.abs(x);let d=9;for(const m of M)d=d>8?m.f(x,y,z):smin(d,m.f(x,y,z),m.k);
 // the groove down the middle of the chest and back, the navel
 if(y>1.02&&y<1.44){d+=.0042*Math.exp(-((x/.0125)**2))*ss(1.03,1.09,y)*ss(1.44,1.38,y)*(z>0?1:.9)}if(z>0)d+=.006*Math.exp(-(x*x+(y-1.083)**2)/.00007);return face(d,x,y,z)};
/* ---------- clothes ---------- */
const slice=(T,y)=>{let i=0;while(i<T.length-2&&T[i+1][0]<y)i++;const k=lim((y-T[i][0])/(T[i+1][0]-T[i][0]),0,1),q=k*k*(3-2*k);return T[i].slice(1).map((v,j)=>mix(v,T[i+1][j+1],q))};
const oval=(x,z,w,d)=>{const a=Math.hypot(x/w,z/d);return(a-1)*Math.min(w,d)*(a>.01?1/Math.max(.6,Math.hypot(x/w/w,z/d/d)/a*Math.min(w,d)):1)};
const trunk=(x,y,z)=>{let d=9;for(const m of M)if(m.bone<2&&m!==M[3]&&m.g!==1||m.g===5)d=smin(d,m.f(x,y,z),.05);return d};
const JT=[[.93,.196,.150],[1.02,.186,.140],[1.08,.176,.130],[1.16,.167,.122],[1.28,.172,.133],[1.38,.177,.137],[1.46,.165,.104],[1.52,.150,.075]];
const jersey=(x0,y,z)=>{const x=Math.abs(x0),[w,q]=slice(JT,y),a=Math.atan2(z,x0);let d=smin(oval(x,z+.004,w,q),trunk(x,y,z)-.010,.03);
 const low=ss(1.24,1.0,y);d-=(.007*(vn(x0*8+3,y*7,z*8)-.5)+.0045*Math.sin(a*6+vn(x0*4,y*3,z*4)*6+y*5))*(.2+low)*ss(1.02,1.07,y);
 d=smax(d,-egg(x,y,z,[0,1.560,.050],[.078,.118,.105]),.008);d=smax(d,-egg(x,y,z,[0,1.560,-.075],[.080,.062,.10]),.008);d=smax(d,-egg(x,y,z,[.262,1.470,-.012],[.108,.135,.135],0,-.12),.010);return smax(smax(d,.965-y,.011),y-1.575,.01)};
const ST=[[.54,.136,.112,.116],[.70,.121,.104,.111],[.84,.106,.098,.106],[.94,.086,.082,.110]];
const shorts=(x0,y,z)=>{const x=Math.abs(x0),[cx,w,q]=slice(ST,Math.min(y,.94)),a=Math.atan2(z,x-cx),f=ss(.92,.56,y);let d=oval(x-cx,z-.002,w,q);
 d-=(.0085*Math.sin(a*6+vn(x0*4,y*5,z*4)*6)+.007*(vn(x0*11,y*7,z*11)-.5))*f*1.5;const [hw,hq]=slice([[.80,.178,.122],[.92,.176,.128],[.99,.158,.112],[1.04,.150,.106]],y);let h=oval(x,z+.004,hw,hq);h-=.007*(vn(x0*14,y*9,z*14)-.5)+.003*Math.sin(Math.atan2(z,x0)*34)*ss(.985,1.01,y);h=smax(h,.845-y,.03);d=smax(d,y-.95,.03);d=smax(d,.015*ss(.875,.80,y)-x,.012);d=smin(d,h,.03);d=smin(d,Math.min(...[M[0],M[1]].map(m=>m.f(x,y,z)))-.006,.02);return smax(smax(d,.552-y,.014),y-1.028,.010)};
const shoe=(x0,y,z)=>{const x=Math.abs(x0);let d=smin(cone(x,y,z,[.103,.055,-.058],[.104,.062,.03],.040,.041),cone(x,y,z,[.104,.060,.02],[.112,.036,.150],.040,.030),.03);d=smin(d,cone(x,y,z,[.103,.06,-.026],[.103,.135,-.020],.041,.043),.03);const s=smin(smin(egg(x,y,z,[.104,.018,-.045],[.043,.034,.052]),egg(x,y,z,[.114,.018,.115],[.050,.034,.078]),.05),cone(x,y,z,[.104,.018,-.04],[.112,.018,.12],.036,.044),.03);d=smin(d,smax(s,Math.abs(y-.018)-.0185,.006),.006);d=smax(d,-cone(x,y,z,[.103,.118,-.020],[.103,.20,-.016],.032,.036),.006);return smax(d,-y,.004)};
const skull=(x,y,z)=>smin(egg(x,y,z,[0,1.752,-.020],[.0755,.088,.0965]),egg(x,y,z,[0,1.765,.048],[.050,.036,.036]),.03);
// short hair, longer on top, brushed to one side
const hair=(x0,y,z)=>{const x=Math.abs(x0),top=ss(1.755,1.80,y+z*.10),line=1.775-.055*ss(.045,-.03,z)-.052*ss(.0,-.075,z)+.010*ss(.02,.055,x)*ss(.02,.06,z),w=vn(x0*30+z*16,y*12,z*30-x0*12);let d=skull(x,y,z)-mix(.0035,.0225,top)-.009*top*(vn(x0*46+z*42,y*18,z*20)-.5)*2-.0035*(w-.5);d-=.012*ss(.02,.075,z)*top*ss(-.05,.04,x0+.01);return smax(d,line-y+.006*(vn(x0*70,7,z*70)-.5),.007)};

/* ---------- triangles ---------- */
function net(f,lo,hi,c){const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/c)+1),[X,Y,Z]=N,g=new Float32Array(X*Y*Z).fill(1),at=(i,j,k)=>i+X*(j+Y*k);
 // look roughly first, and only work out the parts near the skin
 const B=4;for(let k=0;k<Z;k+=B)for(let j=0;j<Y;j+=B)for(let i=0;i<X;i+=B){const m=f(lo[0]+(i+B/2)*c,lo[1]+(j+B/2)*c,lo[2]+(k+B/2)*c),far=Math.abs(m)>c*B*1.6+.012;for(let r=k;r<Math.min(Z,k+B);r++)for(let q=j;q<Math.min(Y,j+B);q++)for(let p=i;p<Math.min(X,i+B);p++)g[at(p,q,r)]=far?m:f(lo[0]+p*c,lo[1]+q*c,lo[2]+r*c)}
 const id=new Int32Array(X*Y*Z).fill(-1),P=[],I=[];for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let m=0,sx=0,sy=0,sz=0,n=0;const v=[];for(let q=0;q<8;q++){v[q]=g[at(i+(q&1),j+(q>>1&1),k+(q>>2))];if(v[q]<0)m|=1<<q}if(!m||m===255)continue;for(let a=0;a<8;a++)for(const b of[a|1,a|2,a|4]){if(b===a||(v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t;n++}id[at(i,j,k)]=P.length/3;P.push(lo[0]+(i+sx/n)*c,lo[1]+(j+sy/n)*c,lo[2]+(k+sz/n)*c)}
 const q4=(a,b,d,e,flip)=>{if(a<0||b<0||d<0||e<0)return;flip?I.push(a,d,b,a,e,d):I.push(a,b,d,a,d,e)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const o=g[at(i,j,k)]<0;if(o!==g[at(i+1,j,k)]<0)q4(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!o);if(o!==g[at(i,j+1,k)]<0)q4(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!o);if(o!==g[at(i,j,k+1)]<0)q4(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!o)}
 const n=new Float32Array(P.length),e=c*.45;for(let q=0;q<P.length;q+=3)for(let w=0;w<3;w++){const [x,y,z]=[P[q],P[q+1],P[q+2]],d=f(x,y,z),a=[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)],l=Math.hypot(...a)||1;for(let i=0;i<3;i++){n[q+i]=a[i]/l;if(w<2)P[q+i]-=a[i]/l*lim(d,-c,c)*.85}}
 return{P,N:n,I}}
const join=(a,b)=>{const o=a.P.length/3;return{P:a.P.concat(b.P),N:Float32Array.from([...a.N,...b.N]),I:a.I.concat(b.I.map(i=>i+o))}};
// how open to the sky each point is
function shade(m,f,far=.16,n=20){const c=m.P.length/3,A=new Float32Array(c);for(let i=0;i<c;i++){let s=0,t=0;const N=[m.N[i*3],m.N[i*3+1],m.N[i*3+2]];for(let j=0;j<n;j++){const y=1-2*(j+.5)/n,q=Math.sqrt(1-y*y),h=j*2.39996+i*.7;let d=[q*Math.cos(h),y,q*Math.sin(h)];const w=d[0]*N[0]+d[1]*N[1]+d[2]*N[2];if(w<.05)continue;let o=1;for(const e of[.008,.02,.045,.085,far]){const v=f(m.P[i*3]+N[0]*.003+d[0]*e,m.P[i*3+1]+N[1]*.003+d[1]*e,m.P[i*3+2]+N[2]*.003+d[2]*e);if(v<0){o=.15+.6*(e/far);break}o=Math.min(o,.45+.55*lim(v/(e*w*.8+1e-4),0,1))}s+=o*w;t+=w}A[i]=t?s/t:1}m.A=A;return m}
// which bones move a point, and which muscle it is on
const SOFT={0:.030,1:.030,2:.022,5:.026,6:.016,9:.030,10:.018,12:.014},side=b=>b<3?b:b===12?11:b-2;
function bones(m,only){const c=m.P.length/3;m.B=new Uint8Array(c*4);m.W=new Uint8Array(c*4);m.G=new Uint8Array(c);for(let i=0;i<c;i++){const [x0,y,z]=[m.P[i*3],m.P[i*3+1],m.P[i*3+2]],x=Math.abs(x0),D={};let g=0,b=9;for(const q of M){const d=q.f(x,y,z);if(D[q.bone]===undefined||d<D[q.bone])D[q.bone]=d;const e=d+(q.g?0:.0045);if(e<b){b=e;g=q.g}}m.G[i]=g;
  // near the middle of the body both legs pull
  let L=Object.entries(D).filter(([k])=>!only||only.includes(+k)).map(([k,d])=>[+k,d]);const lo=Math.min(...L.map(q=>q[1]));L=L.map(([k,d])=>[k,Math.exp(-Math.max(0,d-lo)/SOFT[k])]);
  // the hinge of a joint decides how much the lower part follows
  const W=new Map(),put=(k,w)=>w>1e-3&&W.set(k,(W.get(k)||0)+w),mir=x0<0;for(const [k,w] of L){if(k<3)put(k,w);else if(k===9){const h=ss(-.02,.02,x);put(mir?7:9,w*(.5+.5*h));put(mir?9:7,w*(.5-.5*h))}else put(mir?side(k):k,w)}
  // joints: a smooth hand over from one bone to the next along the limb
  const joint=(u,l,p,dir,s)=>{const U=W.get(u)||0,V=W.get(l)||0;if(U+V<1e-3)return;const t=ss(-s,s,(x-p[0])*dir[0]+(y-p[1])*dir[1]+(z-p[2])*dir[2]);W.set(u,(U+V)*(1-t));W.set(l,(U+V)*t)};const ar=[.766,-.643,.0],T=[.752,-.632,.0];joint(mir?3:5,mir?4:6,E_,T,.042);joint(mir?7:9,mir?8:10,[.101,.505,0],[0,-1,0],.055);joint(mir?8:10,mir?11:12,[.103,.085,-.01],[0,-.75,.66],.028);
  {const a=W.get(0)||0,b2=W.get(1)||0;if(a+b2>1e-3){const t=ss(1.06,1.26,y);W.set(0,(a+b2)*(1-t));W.set(1,(a+b2)*t)}const n1=W.get(1)||0,n2=W.get(2)||0;if(n1+n2>1e-3&&y>1.4){const t=ss(1.485,1.60,y);W.set(1,(n1+n2)*(1-t));W.set(2,(n1+n2)*t)}}
  let R=[...W].sort((a,b)=>b[1]-a[1]).slice(0,4);const t=R.reduce((a,q)=>a+q[1],0);let left=255;R.forEach(([k,w],j)=>{const v=j===R.length-1?left:Math.min(left,Math.round(w/t*255));m.B[i*4+j]=k;m.W[i*4+j]=v;left-=v})}return m}
function pack(L){const H=[],B=[];let o=0;const put=(a)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4,s=o;B.push(b,Buffer.alloc(pad));o+=b.length+pad;return s};for(const [name,m] of L){const n=m.P.length/3,lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<n*3;i++){lo[i%3]=Math.min(lo[i%3],m.P[i]);hi[i%3]=Math.max(hi[i%3],m.P[i])}const p=new Uint16Array(n*3),q=new Int8Array(n*3),a=new Uint8Array(n);for(let i=0;i<n*3;i++){p[i]=Math.round((m.P[i]-lo[i%3])/(hi[i%3]-lo[i%3])*65535);q[i]=Math.round(m.N[i]*127)}for(let i=0;i<n;i++)a[i]=Math.round(lim(m.A[i],0,1)*255);H.push({name,n,i:m.I.length,lo,hi,p:put(p),q:put(q),a:put(a),g:put(m.G),b:put(m.B),w:put(m.W),x:put(n>65535?new Uint32Array(m.I):new Uint16Array(m.I))})}
 const h=Buffer.from(JSON.stringify({home:HOME,tip:TIP,parts:H}));const l=Buffer.alloc(4);l.writeUInt32LE(h.length+(4-h.length%4)%4);return Buffer.concat([l,h,Buffer.alloc((4-h.length%4)%4,32),...B])}
const t0=Date.now(),fine=+process.argv[2]||1,log=(n,m)=>(console.log(n,m.P.length/3,'points',((Date.now()-t0)/1000).toFixed(1)+'s'),m);
const low=net(skin,[-.68,-.01,-.20],[.68,1.610,.20],.0082*fine),head=net(skin,[-.10,1.585,-.135],[.10,1.86,.125],.0036*fine),all=(x,y,z)=>skin(x,y,z);
const parts=[['body',bones(shade(log('body',join(low,head)),all))]];
parts.push(['jersey',bones(shade(log('jersey',net(jersey,[-.24,.93,-.18],[.24,1.62,.19],.0088*fine)),jersey),[0,1,5])]);
parts.push(['shorts',bones(shade(log('shorts',net(shorts,[-.29,.53,-.18],[.29,1.05,.19],.0086*fine)),shorts),[0,9])]);
parts.push(['shoes',bones(shade(log('shoes',net(shoe,[-.18,-.01,-.13],[.18,.18,.21],.0064*fine)),shoe),[10,12])]);
parts.push(['hair',bones(shade(log('hair',net(hair,[-.11,1.60,-.15],[.11,1.88,.13],.0048*fine)),hair,.06),[2])]);
const out=pack(parts);fs.writeFileSync(new URL('../real/body.bin',import.meta.url),out);console.log('body.bin',(out.length/1e6).toFixed(2),'MB');
