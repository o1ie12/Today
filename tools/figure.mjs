/* The person on the Fitness page, as dots. Run once with: node tools/figure.mjs [picture.bmp]
   It sculpts someone standing still, spreads dots evenly over the skin, and writes where each one is, which way it faces, how deep in a crease it sits, and its muscle. */
import fs from 'node:fs';
const src=fs.readFileSync(new URL('./body.mjs',import.meta.url),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
// the solids and the triangle maker are shared with body.mjs
const kit=cut('const lim=','/* ---------- bones')+cut('function net(','const join=')+cut('function shade(','// which bones')+'export{lim,mix,ss,TAU,smin,smax,cone,egg,vn,net,shade}';
const {lim,mix,ss,TAU,smin,smax,cone,egg,vn,net,shade}=await import('data:text/javascript,'+encodeURIComponent(kit));
const G={none:0,chest:1,shoulders:2,arms:3,core:4,back:5,glutes:6,quads:7,hams:8,calves:9},M=[];
const C=(g,k,...a)=>M.push({g:G[g],k,f:(x,y,z)=>cone(x,y,z,...a)}),O=(g,k,...a)=>M.push({g:G[g],k,f:(x,y,z)=>egg(x,y,z,...a)});
/* trunk */
O('none',.04,[0,.955,-.004],[.146,.100,.094]);O('core',.05,[0,1.085,.002],[.131,.16,.086]);O('none',.05,[0,1.300,-.012],[.143,.200,.106]);
C('none',.04,[0,1.440,-.022],[.140,1.452,-.022],.064,.050);
O('chest',.045,[.074,1.374,.046],[.092,.064,.040],-.20,.12);C('chest',.03,[.06,1.405,.052],[.155,1.435,.018],.030,.030);
C('back',.034,[.128,1.385,-.045],[.080,1.10,-.042],.030,.022,.026,.35);O('back',.03,[.076,1.385,-.078],[.078,.090,.040],.1,.3);C('back',.024,[.032,1.36,-.094],[.030,1.00,-.070],.021,.024,.008);
C('back',.034,[.018,1.560,-.040],[.128,1.478,-.030],.026,.028,.004);C('back',.03,[0,1.49,-.055],[.02,1.34,-.094],.036,.020);
for(const y of[1.240,1.180,1.116])O('core',.018,[.0320,y,.0745-(1.24-y)*.02],[.033,.0305,.0160]);O('core',.018,[.030,1.035,.070],[.035,.060,.022],.1);O('core',.045,[.095,1.075,.008],[.040,.095,.060],0,-.05);for(let i=0;i<3;i++)C('core',.022,[.110-.004*i,1.285-i*.036,.034],[.084,1.255-i*.036,.058],.011,.008);
O('glutes',.024,[.074,.925,-.056],[.078,.086,.064],.15);C('glutes',.03,[.128,1.00,-.012],[.134,.88,-.01],.030,.030,.008);
/* neck and head */
C('none',.026,[0,1.465,-.034],[0,1.635,-.014],.055,.0505);C('none',.012,[.054,1.640,-.022],[.014,1.490,.026],.011,.008,.002);C('none',.012,[.014,1.485,.036],[.140,1.488,.004],.009,.011);
O('none',.03,[0,1.752,-.020],[.0755,.088,.0965]);O('none',.03,[0,1.700,.022],[.0625,.092,.066]);C('none',.022,[.0480,1.664,-.004],[.021,1.617,.055],.0175,.0165);O('none',.016,[0,1.6165,.069],[.021,.0155,.0170]);O('none',.012,[0,1.7265,.074],[.046,.0085,.016]);
C('none',.010,[0,1.7235,.0790],[0,1.6815,.1010],.0065,.0105);O('none',.008,[0,1.6430,.0775],[.0200,.0085,.0090]);O('none',.010,[.0755,1.7000,-.0140],[.0070,.0270,.0165],.20,-.14);
/* arms, hanging a little away from the body with the elbows soft */
const S=[.182,1.452,-.018],E=[.240,1.172,-.036],R=[.268,.925,.022],al=(t,o=0,up=0)=>{const a=t<1?S:E,b=t<1?E:R,h=t<1?t:t-1;return[mix(a[0],b[0],h)+up*.98,mix(a[1],b[1],h)+up*.2,mix(a[2],b[2],h)+o]};
C('shoulders',.05,[.120,1.482,-.022],[.176,1.462,-.018],.030,.030);O('shoulders',.036,[.190,1.432,-.018],[.050,.066,.054],0,.25);C('shoulders',.018,[.176,1.462,.012],al(.50,.002,.016),.032,.012,.018,.4);C('shoulders',.018,[.176,1.460,-.040],al(.48,-.010,.014),.030,.012,.014,.4);C('shoulders',.016,[.180,1.468,-.016],al(.54,-.002,.024),.028,.010,.015,.42);
C('arms',.03,S,E,.041,.0320);C('arms',.014,al(.24,.020,-.002),al(.95,.018,0),.020,.013,.0155,.6);C('arms',.016,al(.18,-.022,.004),al(.86,-.017,.004),.022,.016,.0155,.42);C('arms',.016,al(.30,-.014,.014),al(.80,-.016,.010),.017,.012,.010,.4);O('none',.012,al(1,-.022),[.016,.016,.014]);
C('arms',.02,E,R,.0320,.0200,.004,.3);C('arms',.016,al(.93,.010,.012),al(1.62,.012,.002),.018,.012,.013,.42);C('arms',.016,al(1.02,-.006,-.010),al(1.68,.000,-.004),.020,.012,.010,.35);C('none',.012,al(1.72,.008),al(1.99,.009),.0175,.0170);C('none',.012,al(1.72,-.008),al(1.99,-.009),.0175,.0170);
/* hands, palms in, fingers loosely curled, thumbs to the front */
O('none',.012,[.271,.866,.030],[.0155,.050,.040],-.12,.05);for(const [z,l,q]of[[.058,.070,.0088],[.038,.078,.0092],[.018,.073,.0088],[.000,.058,.0078]]){const k=[.274,.828,z],m=[.272,.828-l*.56,z+.004],e=[.258,.828-l,z+.006];C('none',.005,k,m,q,q*.95);C('none',.003,m,e,q*.95,q*.82)}
C('none',.010,[.264,.892,.052],[.258,.846,.080],.0125,.0100);C('none',.004,[.258,.846,.080],[.254,.812,.084],.0098,.0082);
/* legs */
const H=[.092,.915,0],K=[.104,.500,.006],A=[.110,.090,-.020];
C('none',.03,H,K,.074,.046,.006,.3);C('quads',.020,[.094,.855,.034],[.104,.555,.036],.036,.018,.020,.45);C('quads',.022,[.134,.840,.004],[.130,.560,.020],.030,.016,.018,.45);O('quads',.016,[.0775,.590,.026],[.026,.055,.030],.05,.10);C('quads',.03,[.046,.850,0],[.082,.62,-.004],.038,.026,.010,.35);
C('hams',.018,[.076,.860,-.038],[.083,.545,-.026],.032,.013,.022,.5);C('hams',.018,[.116,.850,-.034],[.128,.545,-.020],.030,.012,.020,.5);
O('none',.014,[.104,.506,.036],[.025,.030,.019]);C('none',.02,[.104,.535,.006],[.104,.47,.002],.043,.041);C('none',.02,[.104,.47,.002],A,.038,.0265);C('none',.012,[.101,.46,.024],[.106,.16,.006],.018,.014);
O('calves',.018,[.0835,.372,-.034],[.030,.092,.034],.06,.05);O('calves',.018,[.1245,.385,-.030],[.027,.086,.031],.06,-.05);C('calves',.02,[.105,.33,-.030],[.109,.10,-.046],.026,.0095);O('calves',.02,[.130,.36,.008],[.019,.10,.021]);O('none',.01,[.135,.098,-.018],[.011,.016,.013]);O('none',.01,[.084,.105,-.012],[.011,.016,.013]);
/* trainers */
C('none',.022,[.110,.056,-.058],[.114,.058,.03],.037,.038);C('none',.022,[.112,.058,.02],[.126,.034,.135],.037,.027);C('none',.02,[.110,.06,-.026],[.110,.115,-.020],.036,.036);
const body=(x,y,z)=>{x=Math.abs(x);let d=9;for(const m of M)d=d>8?m.f(x,y,z):smin(d,m.f(x,y,z),m.k);if(y>1.02&&y<1.44)d+=.0060*Math.exp(-((x/.0125)**2))*ss(1.03,1.09,y)*ss(1.44,1.38,y);if(y>1.56){d=smax(d,-egg(x,y,z,[.0320,1.7095,.0930],[.0190,.0115,.0170],0,-.06),.012);d=smax(d,-egg(x,y,z,[.043,1.655,.090],[.015,.020,.012]),.025)}
 return smax(d,-y,.006)};
const short=(x,y,z)=>smin(egg(x,y,z,[0,1.757,-.018],[.0805,.090,.0995]),egg(x,y,z,[0,1.795,.030],[.060,.040,.056]),.03);
const hair=(x0,y,z)=>{const x=Math.abs(x0),line=1.778-.050*ss(.045,-.03,z)-.050*ss(0,-.075,z)+.008*ss(.02,.055,x)*ss(.02,.06,z);return smax(short(x,y,z)-.004*(vn(x0*46+z*30,y*20,z*26)-.5),line-y,.008)};
/* shorts, to a hand above the knee */
const slice=(L,y)=>{let i=0;while(i<L.length-2&&L[i+1][0]<y)i++;const k=lim((y-L[i][0])/(L[i+1][0]-L[i][0]),0,1);return L[i].slice(1).map((v,j)=>mix(v,L[i+1][j+1],k*k*(3-2*k)))};
const oval=(x,z,w,d)=>(Math.hypot(x/w,z/d)-1)*Math.min(w,d);
const shorts=(x0,y,z)=>{const x=Math.abs(x0),[cx,w,q]=slice([[.60,.108,.084,.092],[.74,.101,.086,.096],[.86,.091,.086,.096],[.94,.082,.078,.098]],Math.min(y,.94)),a=Math.atan2(z,x-cx);let d=oval(x-cx,z,w,q);d-=.0045*Math.sin(a*5+vn(x0*4,y*4,z*4)*5)*ss(.90,.62,y);const [hw,hq]=slice([[.80,.170,.110],[.92,.166,.116],[.99,.150,.104],[1.03,.142,.096]],y);d=smax(d,.008*ss(.86,.78,y)-x,.010);d=smin(d,smax(oval(x,z+.004,hw,hq),.84-y,.03),.03);return smax(smax(d,.600-y,.010),y-1.020,.008)};
const all=(x,y,z)=>Math.min(body(x,y,z),hair(x,y,z),shorts(x,y,z));
const t0=Date.now(),m=net(all,[-.36,-.01,-.20],[.36,1.88,.20],.006);
/* dots: many places on the skin, thrown away until none are too close. closer together where there is more to see */
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,NT=m.I.length/3,CU=new Float64Array(NT);let sum=0;const P=i=>[m.P[i*3],m.P[i*3+1],m.P[i*3+2]],Nn=i=>[m.N[i*3],m.N[i*3+1],m.N[i*3+2]];
for(let i=0;i<NT;i++){const [a,b,c]=[P(m.I[i*3]),P(m.I[i*3+1]),P(m.I[i*3+2])],u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]);sum+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);CU[i]=sum}
const GAP=+(process.env.GAP||.0121),grid=new Map(),D=[],gap=(x,y,z)=>GAP*(y>1.6?.74:Math.abs(x)>.24&&y<.92?.68:y<.12?.85:1);
for(let n=0;n<420000;n++){const r=rnd()*sum;let lo=0,hi=NT-1;while(lo<hi){const q=lo+hi>>1;CU[q]<r?lo=q+1:hi=q}let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const I=[0,1,2].map(j=>m.I[lo*3+j]),A_=I.map(P),B_=I.map(Nn),p=[0,1,2].map(j=>A_[0][j]*(1-u-v)+A_[1][j]*u+A_[2][j]*v),g=gap(...p),c=p.map(q=>Math.floor(q/GAP));let ok=true;for(let i=-1;i<2&&ok;i++)for(let j=-1;j<2&&ok;j++)for(let k=-1;k<2&&ok;k++)for(const q of grid.get([c[0]+i,c[1]+j,c[2]+k]+'')||[])if((q.p[0]-p[0])**2+(q.p[1]-p[1])**2+(q.p[2]-p[2])**2<g*g){ok=false;break}if(!ok)continue;
 const nn=[0,1,2].map(j=>B_[0][j]*(1-u-v)+B_[1][j]*u+B_[2][j]*v),l=Math.hypot(...nn),o={p,n:nn.map(q=>q/l)},k=c+'';grid.has(k)||grid.set(k,[]);grid.get(k).push(o);D.push(o)}
const sh=shade({P:D.flatMap(o=>o.p),N:D.flatMap(o=>o.n)},all,.10,24).A;
D.forEach((o,i)=>{const [x,y,z]=o.p,X=Math.abs(x),b=body(x,y,z),on=shorts(x,y,z)<b-.002;let g=0,best=9;for(const q of M){const d=q.f(X,y,z)+(q.g?0:.0045);if(d<best){best=d;g=q.g}}
 // on the trunk the muscles meet, so there it goes by where you are and not by which solid is nearest
 if(X<.165&&y>.98&&y<1.50&&g!==2&&g!==3){const f=o.n[2];if(f>-.15&&z>-.01)g=y>1.318-.02*Math.cos(X*18)&&y<1.462-.10*Math.max(0,X-.06)?1:y<1.31?4:0;else g=z<0?5:4}if(hair(x,y,z)<b-.001)g=0;o.g=g+(on?16:0)+(hair(x,y,z)<b-.001?32:0);o.a=sh[i]});
// top to bottom, so the dots fly in as a body and not as noise
D.sort((a,b)=>b.p[1]-a.p[1]);const out=Buffer.alloc(D.length*11);D.forEach((o,i)=>{const k=i*11;for(let j=0;j<3;j++){out.writeInt16LE(Math.round(o.p[j]*10000),k+j*2);out.writeInt8(Math.round(o.n[j]*127),k+6+j)}out[k+9]=o.g;out[k+10]=Math.round(o.a*255)});
fs.writeFileSync(new URL('../figure.js',import.meta.url),`/* made by tools/figure.mjs: the person on the Fitness page, 11 bytes a dot */\nconst PERSON='${out.toString('base64')}';\n`);console.log(D.length,'dots',(Date.now()-t0)/1000,'s');
/* a picture to check it by: front, three quarters, side, back */
if(process.argv[2]){const W=1840,HH=900,px=Buffer.alloc(W*HH*3,30),T=[0,.6,1.57,3.14];T.forEach((t,v)=>{const c=Math.cos(t),s=Math.sin(t);for(const o of D){const X=o.p[0]*c+o.p[2]*s,Z=o.n[2]*c-o.n[0]*s,nx=o.n[0]*c+o.n[2]*s;if(Z<.04)continue;const L=Math.max(0,-nx*.45+o.n[1]*.5+Z*.6)*(.35+.65*o.a),q=60+195*Math.min(1,L*1.05)*(o.g&16?.6:1),r=Math.max(1,Math.round(1+1.3*Z)),cx=Math.round(230+v*460+X*460),cy=Math.round(880-o.p[1]*465);for(let j=0;j<=r;j++)for(let i=0;i<=r;i++){const k=((HH-1-(cy+j))*W+cx+i)*3;if(k>=0&&k<px.length){px[k]=q*.6;px[k+1]=q*.78;px[k+2]=q}}}});const h=Buffer.alloc(54);h.write('BM');h.writeUInt32LE(54+px.length,2);h.writeUInt32LE(54,10);h.writeUInt32LE(40,14);h.writeInt32LE(W,18);h.writeInt32LE(HH,22);h.writeUInt16LE(1,26);h.writeUInt16LE(24,28);h.writeUInt32LE(px.length,34);fs.writeFileSync(process.argv[2],Buffer.concat([h,px]))}
