/* The games in Play that move: Worm rider, Web swing and Buzzer beater. These are the rules; the pictures are made in real/. */

/* ---------- Worm rider ----------
   You wait on a dune. The worm comes, you hook it as it passes, and then you ride: pulling the hooks keeps it out of the sand but makes it slow to turn,
   and every turn throws you the other way. Past half a kilometre the storm starts. */
PLAY.MADE.worm=o=>{const {V,lim,mix,ease,near,cam,dune,sand,aim,bit,burst,sfx,tone,rush}=PLAY;
const R=9,LEN=230,SP=1.5,RIDE=30,SUN=V.norm([.62,.42,.6]),BG=[.045,.034,.028],SAND=[.93,.7,.42],DEEP=[.52,.27,.13],SKIN=[.96,.8,.58],HOT=[1,.42,.16],PALE=[1,.95,.84];
const RINGS=(()=>{const L=[];for(let u=0;u<10;u+=.7)L.push(u);for(let u=10;u<62;u+=u>24&&u<48?.4:.7)L.push(u);for(let u=62;u<LEN;u+=2.2)L.push(u);return L})();
const s={t:0,mode:'call',near:()=>round_(s.x,s.z,2),a:Math.PI,x:R+5.5,z:o.again?-190:-330,sp:46,trail:[],run:0,steer:0,want:0,bal:0,bv:0,up:1,pull:false,spice:0,gust:0,gt:4,gw:0,strikes:[],flash:0,got:new Set(),mt:0,rider:[0,0,0],rv:[0,0,0],shake:0,miss:0,thump:0,bore:0};
for(let i=Math.ceil((LEN+30)/SP);i>=0;i--)s.trail.push([s.x,s.z-i*SP*Math.cos(0)]);let over_=0;
const eye=[0,dune(0,0)+2.3,0],look=[s.x,8,-80];
let wind=PLAY.hum('bandpass',500,.6),deep=PLAY.hum('lowpass',70,1.2);
// a rock or a patch of spice in each square of the desert, always in the same place
const cells=new Map(),cell=(i,j)=>{const k=i+','+j;let c=cells.get(k);if(c!==undefined)return c;const r=(a)=>{const v=Math.sin(i*127.1+j*311.7+a*74.7)*43758.5453;return v-Math.floor(v)},x=(i+.2+.6*r(1))*92,z=(j+.2+.6*r(2))*92,q=r(3);c=null;if(Math.hypot(x,z)>210){if(q<.36)c={k,rock:1,x,z,r:7+r(4)*11,h:14+r(5)*30,v:r(6)*3|0};else if(q>.8)c={k,x,z,r:11}}cells.set(k,c);if(cells.size>900)cells.clear();return c};
const round_=(x,z,m)=>{const a=Math.round(x/92-.5),b=Math.round(z/92-.5),L=[];for(let i=a-m;i<=a+m;i++)for(let j=b-m;j<=b+m;j++){const c=cell(i,j);if(c)L.push(c)}return L};
const smooth=(x,z)=>(dune(x,z)*2+dune(x+8,z)+dune(x-8,z)+dune(x,z+8)+dune(x,z-8))/6,// where the body is, u metres behind the mouth. the trail has a point every SP metres, and a smooth curve goes through them.
// past the last point it carries on the way the head is going, so nothing ever jumps when a new point is added
 at_=i=>{const L=s.trail,n=L.length-1;if(i<=n)return L[Math.max(0,i)];const q=(i-n+(s.laid||0))*SP-s.run;return[s.x+Math.sin(s.a)*q,s.z-Math.cos(s.a)*q]},
 along=u=>{const f=s.trail.length-1-(s.laid||0)+(s.run-u)/SP,i=Math.floor(f),k=f-i,a=at_(i-1),b=at_(i),c=at_(i+1),d=at_(i+2),g=j=>b[j]+.5*k*(c[j]-a[j]+k*(2*a[j]-5*b[j]+4*c[j]-d[j]+k*(3*(b[j]-c[j])+d[j]-a[j])));return[g(0),g(1)]};
const girth=u=>R*(u<9?.72+.28*Math.sqrt(u/9):u>LEN-70?Math.max(.12,(LEN-u)/70)**.7:1);
// the middle of the body at u metres behind the mouth
function mid(u){const [x,z]=along(u),head=Math.exp(-u*u/500),rise=mix(-1.1,.34,s.up)*R,w=Math.max(0,(u-46)/60);return[x,smooth(x,z)+rise+head*(s.mode==='call'?10+7*ease((s.z+190)/170):2.6*s.up)+Math.sin(u*.062-s.t*1.1)*R*Math.min(.95,w)-w*1.1,z]}
const frames=()=>RINGS.map(u=>({u,c:mid(u)})).map((q,i,L)=>{const a=L[Math.max(0,i-1)].c,b=L[Math.min(L.length-1,i+1)].c;q.T=V.norm(V.sub(a,b));q.X=V.norm(V.cross(q.T,[0,1,0]));q.N=V.cross(q.X,q.T);q.r=girth(q.u);return q});
const seat=()=>{const c=mid(RIDE),a=mid(RIDE-3),b=mid(RIDE+3),T=V.norm(V.sub(a,b)),X=V.norm(V.cross(T,[0,1,0])),N=V.cross(X,T),g=s.bal*1.05,r=girth(RIDE)*1.03;return{p:V.add(V.add(c,N,Math.cos(g)*r),X,Math.sin(g)*r),T,X,N,O:V.add(V.mul(N,Math.cos(g)),X,Math.sin(g))}};
const storm=d=>{const q=d%3200;return ease((q-450)/450)*(1-ease((q-2700)/350))*Math.min(1.35,1+Math.floor(d/3200)*.18)};
function lose(why,line){if(s.mode==='lost')return;s.mode='lost';s.lt=0;s.why=why;s.line=line;const q=seat();s.rider=[...q.p];s.rv=V.add(V.mul(q.T,s.sp*.55),V.add([0,9,0],q.X,Math.sign(s.bal||1)*6));s.shake=1;sfx(t=>{rush(t,.8,.5,'lowpass',240);tone(t,90,30,.7,.6)});buzz();wind.to(.05);deep.to(.1)}
function hook(){if(s.mode==='call'){const on=s.z>4&&s.z<RIDE+52;if(!on)return PLAY.note(s.z<=4?'Not yet':'It is gone','',1);s.mode='ride';s.mt=0;s.from=[0,dune(0,0),0];s.dist=0;PLAY.note('You are on','Hold to keep it up. Steer with the arrows or the mouse',4);sfx(t=>{rush(t,.12,.6,'highpass',2500);tone(t,240,60,.3,.5)});buzz()}}
s.dist=0;
function step(dt){s.t+=dt;const lost=s.mode==='lost',d0=dt;if(lost)dt*=.4;
 if(s.mode==='call'){s.sp=near(s.sp,s.z>-60?30:46,2,dt);s.up=near(s.up,1,2,dt);s.thump-=dt;if(s.thump<0&&s.z<0){s.thump=.62;s.beat=s.t;sfx(t=>tone(t,62,34,.22,.5))}
  if(s.z>RIDE+60&&s.miss===0){s.miss=1;PLAY.note('Missed it','It is coming round again',2);setTimeout(()=>{if(PLAY.game()===me&&s.mode==='call')PLAY.again()},1500)}
  if(s.t>1.2&&!s.told){s.told=1;PLAY.note('Wait for it','Press Space, click or pinch as it passes you',5)}if(s.z>4&&!s.now){s.now=1;PLAY.note('Now','',1.4);buzz()}}
 const I=s.mode==='ride'?storm(s.dist):s.mode==='lost'?storm(s.dist):0;s.I=I;
 if(s.mode==='ride'){s.mt+=dt;const kl=PLAY.held('ArrowLeft','a'),kr=PLAY.held('ArrowRight','d'),pull=s.mouse||s.grip||PLAY.held(' ','ArrowUp','w');s.pull=!!pull;const want=kl||kr?(kr?1:0)-(kl?1:0):s.aim??0;s.steer=near(s.steer,want,kl||kr?4:7,dt);const cruise=25+Math.min(13,s.dist/230);s.sp=near(s.sp,cruise*(pull?.86:1),1.5,dt);
  s.a+=s.steer*.62*(pull?.5:1)*dt;const calm=s.mt<2.5;
  // every turn throws you the other way, and the storm pushes from the side
  s.gt-=dt;if(I>.15&&s.gt<0&&!s.gw){s.gw=Math.random()<.5?-1:1;s.ga=0;sfx(t=>rush(t,1.5,.28*I,'bandpass',900,.5,.5))}if(s.gw){s.ga+=dt;s.gust=s.ga<.8?0:s.gw*3.7*Math.min(1.2,I)*Math.sin(Math.min(1,(s.ga-.8)/1.3)*Math.PI);if(s.ga>2.1){s.gw=0;s.gust=0;s.gt=(2.6+Math.random()*2.6)/(.6+I*.6)}}
  const acc=calm?-s.bal*3:-s.steer*1.55*(s.sp/30)+s.gust-s.bal*(1.9-1.1*I);s.bv+=(acc-s.bv*1.7)*dt;s.bal+=s.bv*dt;
  s.up=lim(s.up+(pull?.62:calm?0:-(.115+.05*Math.min(1,s.dist/2500)+.05*I))*dt,0,1);s.dist+=s.sp*dt;s.dv=s.up<.42;
  if(Math.abs(s.bal)>1.02)lose('Thrown off',s.gust&&Math.sign(s.gust)===Math.sign(s.bal)?'The wind took you':'You turned harder than you could hold');else if(s.up<.06)lose('It dived','Hold the hooks to keep it out of the sand');
  const h=[s.x,s.z];for(const c of round_(...h,1)){const d=Math.hypot(c.x-h[0],c.z-h[1]);if(c.rock&&d<c.r+R*.72){lose('Into the rock','They do not move');burst([h[0],dune(...h)+5,h[1]],500,22,SAND,{s:.35,l:2})}else if(!c.rock&&d<c.r+R&&!s.got.has(c.k)){s.got.add(c.k);s.spice++;s.up=1;s.bv*=.2;s.bal*=.35;PLAY.note('Spice',`${s.spice} found. It steadies you`,1.4);burst([c.x,dune(c.x,c.z)+1,c.z],420,17,HOT,{s:.26,l:1.7,g:-7});sfx(t=>{tone(t,420,840,.35,.18);tone(t+.08,630,1260,.4,.14)});buzz()}}
  // lightning looks for a place ahead of you. the ring shows it first
  s.bore-=dt*I;if(I>.5&&s.bore<0){s.bore=1.1+Math.random()*1.6;const q=85+Math.random()*45,w=(Math.random()-.5)*46;s.strikes.push({x:s.x+Math.sin(s.a)*q-Math.cos(s.a)*w,z:s.z-Math.cos(s.a)*q-Math.sin(s.a)*w,t:0})}
  const lap=Math.floor(s.dist/3200),q=s.dist%3200;if(q>500&&s.say!==lap+'a'){s.say=lap+'a';PLAY.note('The storm','Turn the way it pushes you',2.6)}if(q>3000&&s.say!==lap+'b'){s.say=lap+'b';PLAY.note('You are through','The desert is quiet, for a while',3.4);sfx(t=>[196,247,294,392].forEach((f,i)=>tone(t+i*.09,f,f,2,.12,'sine',.3)))}}
 for(const q of s.strikes){q.t+=dt;if(q.t>1.25&&!q.hit){q.hit=1;s.flash=1;sfx(t=>{rush(t,.09,.7,'highpass',1800);rush(t+.05,1.6,.5,'lowpass',160,.8)});burst([q.x,dune(q.x,q.z),q.z],160,16,PALE,{s:.2,l:.9});const p=seat().p;if(s.mode==='ride'&&(Math.hypot(q.x-s.x,q.z-s.z)<11||Math.hypot(q.x-p[0],q.z-p[2])<10))lose('Struck','Keep out of the rings')}}s.strikes=s.strikes.filter(q=>q.t<1.6);s.flash*=Math.exp(-dt*7);
 const m=s.sp*dt;s.x+=Math.sin(s.a)*m;s.z-=Math.cos(s.a)*m;s.run+=m;while(Math.floor(s.run/SP)>(s.laid||0)){s.laid=(s.laid||0)+1;const q=s.run-s.laid*SP;s.trail.push([s.x-Math.sin(s.a)*q,s.z+Math.cos(s.a)*q]);if(s.trail.length>LEN/SP+24)s.trail.shift()}
 spray(dt);PLAY.ac()&&(wind.to(s.mode==='call'?.05:.07+.2*I,420+s.sp*9+I*300),deep.to(s.mode==='call'?.9*ease(1-Math.abs(s.z-10)/260):lost?.12:.34,60+s.sp));
 camera(d0,dt);
 if(lost){s.lt+=d0;const g=dune(s.rider[0],s.rider[2])+.3;s.rv[1]-=15*dt;s.rider=V.add(s.rider,s.rv,dt);if(s.rider[1]<g){s.rider[1]=g;if(s.rv[1]<-3)burst(s.rider,60,5,SAND,{s:.12});s.rv=[s.rv[0]*.6,-s.rv[1]*.25,s.rv[2]*.6]}if(s.lt>1.7&&!PLAY.ended()){const d=Math.round(s.dist),r=PLAY.record('worm',d);PLAY.over(s.why,`${d.toLocaleString()} m${s.spice?`, ${many(s.spice,'patch')} of spice`.replace('patchs','patches'):''}. ${r?'Your longest ride yet':s.line}`)}}
 PLAY.set('p1',s.mode==='call'?'':`${Math.round(s.dist).toLocaleString()} m`);PLAY.set('p2',s.mode!=='ride'?(PLAY.best('worm')?`Best ${PLAY.best('worm').toLocaleString()} m`:''):s.up<.45?'Diving. Pull it up':s.gw&&s.ga<.9?`Wind from the ${s.gw>0?'left':'right'}`:s.spice?`${s.spice} spice`:'')}
// sand thrown up where the body cuts through it
let sprayed=0;function spray(dt){sprayed+=dt*(s.mode==='lost'?260:760);const n=sprayed|0;sprayed-=n;for(let i=0;i<n;i++){const u=Math.random()<.45?Math.random()*14:Math.random()*110,c=mid(u),r=girth(u),h=dune(c[0],c[2]),k=(h-c[1])/r;if(Math.abs(k)>1)continue;const [ax,az]=along(u),[bx,bz]=along(u+2),l=Math.hypot(ax-bx,az-bz)||1,T=[(ax-bx)/l,(az-bz)/l],q=Math.random()<.5?-1:1,w=Math.sqrt(1-k*k)*r;bit([c[0]-T[1]*q*w,h+.2,c[2]+T[0]*q*w],[-T[1]*q*(3+Math.random()*7)+T[0]*s.sp*.25,3+Math.random()*(u<14?11:6),T[0]*q*(3+Math.random()*7)+T[1]*s.sp*.25],SAND,{s:.2,l:.6+Math.random()*.9,k:.75})}}
function camera(dt,w){let e,l,roll=0;if(s.mode==='call'){const h=mid(4),d=Math.hypot(h[0],h[2]);e=[0,dune(0,0)+2.3,0];l=V.add(h,[0,1,0]);if(s.t<1.7&&!o.again)l=V.mix([s.x*.6,9,-60],l,ease(s.t/1.7));s.shake=Math.max(s.shake,lim(1-d/130,0,1)*.6)}
 else{const q=s.mode==='lost'?{p:s.rider,T:s.lT,X:s.lX}:seat();if(s.mode==='ride'){s.lT=q.T;s.lX=q.X}if(s.mode==='lost'){e=[cam.x,Math.max(cam.y,dune(cam.x,cam.z)+2),cam.z];l=s.rider}else{/* the eye rides along with the body, so only turns and bumps are smoothed */if(s.sp0&&s.mt>1.2)for(const i of[0,2]){eye[i]+=q.p[i]-s.sp0[i];look[i]+=q.p[i]-s.sp0[i]}s.sp0=q.p;const p=V.add(V.add(q.p,q.T,-7),[0,1,0],3.7-.8*(1-s.up));p[1]=Math.max(p[1],dune(p[0],p[2])+1.6);e=p;l=V.add(V.add(q.p,q.T,34),[0,1,0],.5);roll=-s.steer*.09-s.bal*.05;const k=ease(s.mt/1.15);if(k<1){e=V.mix(V.add(V.mix([0,dune(0,0)+2.3,0],p,k),[0,1,0],Math.sin(k*Math.PI)*7),p,k);l=V.mix(V.add(mid(8),[0,2,0]),l,k)}}}
 const k=s.mode==='call'||s.mt<1.2?1:s.mode==='lost'?1-Math.exp(-dt*5):1-Math.exp(-dt*9);for(let i=0;i<3;i++){eye[i]+=(e[i]-eye[i])*(s.mode==='ride'&&s.mt>1.2?1-Math.exp(-dt*14):k);look[i]+=(l[i]-look[i])*k}s.shake*=Math.exp(-dt*3);const j=(s.shake*.5+(s.I||0)*.11+(s.mode==='ride'?.035:0));aim([eye[0]+Math.sin(s.t*37)*j,eye[1]+Math.sin(s.t*43+1)*j,eye[2]+Math.sin(s.t*31+2)*j],look);cam.roll=near(cam.roll,roll,5,dt)}
const lens=()=>{cam.f=H*(.92-.1*lim((s.sp-25)/14,0,1))};
const me={step,lens,tag:s,frames,seat,mid,round_,R,again:!!o.again,
 key(k,on){if(!on)return;if(k===' '||k==='ArrowUp'||k==='w')hook();else if(k==='ArrowLeft'||k==='ArrowRight'||k==='a'||k==='d'){s.keys=1;s.ref=null;s.aim=0}},down(){s.mouse=1;if(s.mode==='call')hook()},up(){s.mouse=0},
 // once you steer with the keys, a mouse that only rests there does nothing. it has to be moved on purpose
 move(x){if(s.keys){s.ref??=x;if(Math.abs(x-s.ref)<W*.06)return;s.keys=0}s.aim=lim((x/W-.5)*2.6,-1,1);if(Math.abs(s.aim)<.08)s.aim=0},
 // one hand steers by where it is. with two, tilt them like reins. pinch, or make a fist, to pull
 hands(L){const A=L.filter(h=>!h.miss).sort((a,b)=>a.x-b.x);if(!A.length){s.grip=0;return}s.aim=lim(A.length>1?(A[1].y-A[0].y)/H*3.6:(A[0].x/W-.5)*3,-1,1);if(Math.abs(s.aim)<.1)s.aim=0;const g=A.some(h=>h.on||h.f===0);if(g&&!s.grip)hook();s.grip=g?1:0},
 done:()=>s.lt>9,order:q=>/^(?:hook(?: it)?|now|pull(?: up)?|up)$/.test(q)?()=>{hook();s.up=Math.min(1,s.up+.4);return''}:null};return me};

/* ---------- Web swing ----------
   A line leaves each hand and holds on to the nearest rock in that direction. While you hold it, it pulls and you swing. Let go at the right moment and you fly. */
PLAY.MADE.swing=o=>{const {V,TAU,lim,near,cam,ray,bit,burst,sfx,tone,rush,mine}=PLAY;
const L_=V.norm([.45,.75,.35]),REACH=150,s={t:0,p:[0,7,6],v:[0,7,-21],lines:[null,null],yaw:0,pitch:0,mx:0,my:0,rings:0,got:new Set(),top:0,lost:0,shake:0,turn:0,aimed:null};
const mid=z=>Math.sin(z*.0043)*46*Math.min(1,-z/300)+Math.sin(z*.0111)*14*Math.min(1,-z/300);
// the same rocks every time you come back to a place, new ones as you go on
const made=new Map(),chunk=i=>{if(made.has(i))return made.get(i);const r=a=>{const v=Math.sin(i*91.7+a*47.3)*43758.5453;return v-Math.floor(v)},z=-i*52-34,x=mid(z),q=[];if(i>=0){const k=Math.min(1,i/60);q.push({x:x-(21+r(1)*16+k*5),y:20+r(2)*26,z:z-r(3)*20,r:9+r(4)*8,v:r(5)*5|0},{x:x+(21+r(6)*16+k*5),y:20+r(7)*26,z:z-26-r(8)*18,r:9+r(9)*8,v:r(10)*5|0});if(i%2)q.push({x:x+(r(11)-.5)*26,y:54+r(12)*20,z:z-10,r:11+r(13)*9,v:r(14)*5|0});if(i>5&&i%3===0)q.push({x:x+(r(15)-.5)*22,y:-6-r(16)*16,z:z-14,r:6+r(17)*7,v:r(18)*5|0});if(i>10&&r(19)<k*.5)q.push({x:x+(r(20)-.5)*18,y:12+r(21)*16,z:z-40,r:4+r(22)*3.5,v:r(23)*5|0});q.push({x:x+(r(24)<.5?-1:1)*(70+r(25)*60),y:-40+r(26)*110,z:z-r(27)*40,r:16+r(28)*22,v:r(29)*5|0,far:1})}
 if(i>1&&i%2===0)q.ring={x:x+(r(30)-.5)*12,y:12+r(31)*17,z:z-46,k:i};for(const c of q)c.c=[c.x,c.y,c.z];made.set(i,q);if(made.size>120)made.delete(made.keys().next().value);return q};
const start_={x:0,y:-10,z:8,r:16,v:1,c:[0,-10,8]},rocks=()=>{const a=Math.floor((-s.p[2]-34)/52),L=a<3?[start_]:[];for(let i=Math.max(0,a-1);i<a+8;i++)L.push(...chunk(i));return L};
const form=(d,v)=>1+.17*Math.sin(d[0]*3.1+v*2)+.13*Math.sin(d[1]*4.3+d[2]*2.1+v)+.09*Math.sin(d[2]*7.7+d[0]*5+v*3)+.04*Math.sin(d[1]*17+d[0]*13);
// the best rock for a hand: near the way you point, in front of you, and not below you
function pick(d,hand){let b=null,m=1e9;const c=[cam.x,cam.y,cam.z];for(const q of rocks()){if(q===start_)continue;const w=V.sub(q.c,c),l=V.len(w);if(l>REACH+q.r||q.z>s.p[2]+8||q.y<s.p[1]-6)continue;const ang=Math.acos(lim(V.dot(V.norm(w),d),-1,1))-Math.asin(lim(q.r/l,0,.99)),side=hand===undefined?0:(q.x-s.p[0])*(hand?-1:1)>4?.12:0,e=Math.max(0,ang)+l/REACH*.22+side+(q.far?.25:0)+Math.max(0,34-l)/90;if(e<m){m=e;b=q}}if(!b||m>1.5)return null;
 // where the line lands: on the rock where you point, or its nearest side
 const w=V.sub(c,b.c),B=V.dot(w,d),D=B*B-V.dot(w,w)+b.r*b.r;let p;if(D>0&&-B-Math.sqrt(D)>0)p=V.add(c,d,-B-Math.sqrt(D));else{const n=V.add(c,d,-B),q=V.norm(V.sub(n,b.c));p=V.add(b.c,q,b.r*form(q,b.v)*.97)}return{b,p}}
function shoot(i,d){if(s.lost||PLAY.ended())return;const q=pick(d,i);if(!q){sfx(t=>rush(t,.1,.12,'highpass',3000));return}s.lines[i]={a:q.p,L:V.len(V.sub(q.p,s.p))*.97,t:0,far:V.len(V.sub(q.p,s.p))};if(!s.first)PLAY.calm();s.first=1;sfx(t=>{rush(t,.16,.3,'bandpass',2600,1.4);tone(t+.07,900,260,.09,.12,'triangle')});buzz()}
function drop(i){const l=s.lines[i];if(!l)return;s.lines[i]=null;if(l.t>.15&&s.v[1]>0){s.v=V.mul(s.v,1.05);s.v[1]+=2.4;if(s.v[1]>13&&!s.lines[1-i]&&!(s.flip<1))s.flip=0}sfx(t=>tone(t,300,520,.06,.05,'triangle'))}
function step(dt){s.t+=dt;if(!s.told){s.told=1;PLAY.note(o.again?'':'Hold a mouse button to swing',hOn?'Pinch with either hand, let go to fly':'Left button for the left hand, right for the right. V changes the view',4.5)}
 if(!s.first&&s.t>.9&&s.t<4&&!s.lost){dt*=.16}// time waits for your first line
 const N=3;for(let k=0;k<N;k++){const h=dt/N;s.v[1]-=17*h;let on=0;for(const l of s.lines){if(!l)continue;l.t+=h;if(l.t<.09)continue;on=1;const w=V.sub(l.a,s.p),d=V.len(w),u=V.mul(w,1/d);l.L=Math.min(l.L,d);l.L=Math.max(l.L-9*h,Math.min(l.far*.5,l.L),7);if(d>l.L){const out_=-V.dot(s.v,u);if(out_>0)s.v=V.add(s.v,u,out_);s.v=V.add(s.v,u,(d-l.L)*26*h)}s.v=V.add(s.v,u,(u[1]>.1?17:6)*Math.min(1,d/22)*h)}
  // hanging on, you can lean the way you look. in the air only a little
  const f=[Math.sin(s.yaw+s.mx*.5),0,-Math.cos(s.yaw+s.mx*.5)];s.v=V.add(s.v,f,(on?9:2.2)*h);const sp=V.len(s.v),mx=66;s.v=V.mul(s.v,sp>mx?1-(sp-mx)/sp*h*4:1-.018*h);s.p=V.add(s.p,s.v,h);
  for(const q of rocks()){const w=V.sub(s.p,q.c),d=V.len(w),r=q.r*1.03+1.1;if(d<r){const u=V.mul(w,1/d),i=V.dot(s.v,u);s.p=V.add(q.c,u,r);if(i<0){s.v=V.add(s.v,u,-i*1.45);if(i<-9){s.shake=1;s.v=V.mul(s.v,.72);burst(V.add(q.c,u,q.r),50,9,COL.acct,{s:.14});sfx(t=>{tone(t,110,40,.25,.5);rush(t,.15,.3,'lowpass',500)});buzz()}}}}}
 for(let i=0;i<6;i++){const a=Math.floor((-s.p[2]-34)/52)+i-2,c=chunk(Math.max(0,a)).ring;if(c&&!s.got.has(c.k)){const was=s.p[2]-s.v[2]*dt;if(was>=c.z&&s.p[2]<c.z){if(Math.hypot(s.p[0]-c.x,s.p[1]-c.y)<9.5){s.got.add(c.k);s.rings++;s.v=V.add(s.v,V.norm(s.v),5);s.v[1]+=2;const n_=s.rings;sfx(t=>{const f=330*2**([0,2,4,7,9][n_%5]/12);tone(t,f,f,.5,.16);tone(t+.06,f*1.5,f*1.5,.5,.1)});for(let j=0;j<120;j++){const g=j/120*TAU;bit([c.x+Math.cos(g)*8.5,c.y+Math.sin(g)*8.5,c.z],[Math.cos(g)*8,Math.sin(g)*8,s.v[2]*.4],COL.hot,{s:.18,g:-2})}buzz()}else s.got.add(c.k)}}}
 if(!s.lost)s.top=Math.max(s.top,-s.p[2]);const sp=V.len(s.v),hd=Math.atan2(s.v[0],-s.v[2]);let d=hd-s.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.hypot(s.v[0],s.v[2])>5&&Math.abs(d)<2.2)s.yaw+=d*(1-Math.exp(-dt*1.6));s.pitch=near(s.pitch,Math.atan2(s.v[1],Math.hypot(s.v[0],s.v[2]))*.32+.06,2.5,dt);
 const aimx=PLAY.held('ArrowLeft','q')?-1:PLAY.held('ArrowRight','e')?1:s.ax||0;s.mx=near(s.mx,aimx,7,dt);s.my=near(s.my,s.ay||0,7,dt);cam.x=s.p[0];cam.y=s.p[1];cam.z=s.p[2];s.shake*=Math.exp(-dt*5);s.out=near(s.out??(mine().far?1:0),mine().far?1:0,6,dt);cam.yaw=s.yaw+s.mx*.75+Math.sin(s.t*50)*s.shake*.03;cam.pitch=lim(s.pitch-s.my*.5+Math.sin(s.t*44)*s.shake*.03,-1.2,1.2);
 const pullx=s.lines.reduce((a,l,i)=>a+(l&&l.t>.09?(i?-1:1):0),0);cam.roll=near(cam.roll,pullx*.13*lim(sp/40,0,1)+d*-.1,4,dt);
 if(s.out>.004){// from behind: a little above, and closer when a rock is in the way
  const e=ray(W/2,H/2),up=[0,1,0],from=V.add(s.p,up,-.25);let far=(3.1+1.3*lim(sp/60,0,1))*s.out;for(const q of rocks()){const w=V.sub(from,q.c),b=-V.dot(w,e),c=V.dot(w,w)-(q.r*1.13+.6)**2;if(c<0)continue;const D=b*b-c,k=-b-Math.sqrt(Math.max(0,D));if(D>0&&k>0&&k<far)far=k}s.dist=near(s.dist??far,far,far<s.dist?6:3,dt);const c=V.add(V.add(from,e,-s.dist),up,(.25+.62*lim(s.dist/3,0,1))*s.out+.25*(1-s.out));cam.x=c[0];cam.y=c[1];cam.z=c[2];cam.roll*=1-.5*s.out}
 s.aimed=hOn||s.lost?null:pick(ray(s.cx??W/2,s.cy??H*.36));
 if(!s.lost&&s.p[1]<-74){s.lost=.01;s.lines=[null,null];sfx(t=>{tone(t,220,50,1.4,.3);rush(t,1.4,.2,'lowpass',400)})}if(s.lost){s.lost+=dt;if(s.lost>.7&&!PLAY.ended()){const m=Math.round(s.top),r=PLAY.record('swing',m);PLAY.over(r?'Your longest flight':'You fell',`${m.toLocaleString()} m${s.rings?`, ${many(s.rings,'ring')}`:''}${r?'':PLAY.best('swing')>m?`. Your best is ${PLAY.best('swing').toLocaleString()} m`:''}`)}}
 PLAY.set('p1',`${Math.max(0,Math.round(s.top)).toLocaleString()} m`);PLAY.set('p2',s.p[1]<-28?'Low. Look up and shoot':s.rings?many(s.rings,'ring'):PLAY.best('swing')?`Best ${PLAY.best('swing').toLocaleString()} m`:'')}
const lens=()=>{cam.f=H*(.8-.16*lim((V.len(s.v)-20)/46,0,1))},rings=()=>{const o=[];for(let i=Math.floor((-s.p[2]-34)/52)-1,e=i+9;i<e;i++){const c=i<0?null:chunk(i).ring;if(c&&!s.got.has(c.k))o.push(c)}return o};
const point=()=>ray(s.cx??W/2,s.cy??H*.36),me={step,lens,tag:s,rocks,rings,hd:()=>hOn?s.hd:null,
 down(x,y,b){s.cx=x;s.cy=y;shoot(b,point())},up(x,y,b){drop(b)},move(x,y){s.cx=x;s.cy=y;s.ax=lim((x/W-.5)*2,-1,1);s.ay=lim((y/H-.42)*2,-1,1)},
 tools:()=>[['p_far',mine().far?'First person':'Third person']],act(a){if(a==='p_far'){mine().far=!mine().far;saveState();PLAY.panel()}},
 order(q){const m=/^(?:go |switch |change |turn )?(?:to |on |in |into )?(?:the )?(third|3rd|first|1st)[ -]?person(?: (?:mode|view|camera))?$/.exec(q)||/^(?:show me|see) (my) (?:body|whole body|self)$/.exec(q);return m?()=>{const far=!/first|1st/.test(m[1]);if(!!mine().far!==far)me.act('p_far');return far?'Third person':'First person'}:null},
 key(k,on){if(k==='v'){if(on)me.act('p_far');return}const i={a:0,d:1,'ArrowUp':0,f:0,j:1}[k];if(i!==undefined)on?shoot(i,point()):drop(i);if(k===' '){if(on){s.alt=1-(s.alt??1);shoot(s.alt,V.norm(V.add(V.add([Math.sin(s.yaw),0,-Math.cos(s.yaw)],[0,1,0],.55),[Math.cos(s.yaw),0,Math.sin(s.yaw)],s.alt?.3:-.3)))}else drop(s.alt)}},
 hands(L){const A=L.slice().sort((a,b)=>a.x-b.x),H_=[null,null];if(A.length>1){H_[0]=A[0];H_[1]=A[1]}else if(A.length){const h=A[0];H_[h.hand??(h.x>W/2?1:0)]=h}s.hd=H_;s.ax=s.ay=0;H_.forEach((h,i)=>{if(h){h.hand=i;if((h.on||h.f===0)&&!s.gr?.[i]&&!h.miss){(s.gr??=[])[i]=1;shoot(i,ray(h.x,h.y-H*.06))}else if(!h.on&&h.f>0&&s.gr?.[i]){s.gr[i]=0;drop(i)}}else if(s.gr?.[i]){s.gr[i]=0;drop(i)}})},
 done:()=>true};return me};

/* ---------- Buzzer beater ----------
   Down one, five seconds. The ball flies for real: rim, board, net and floor. What you decide is when to let go, how hard, and where from. */
PLAY.MADE.buzzer=o=>{const {V,lim,mix,ease,near,cam,aim,burst,sfx,tone,rush,mine}=PLAY;
const BALL=[1,.5,.18],WOOD=[.86,.72,.55],LINE=[.96,.95,.92],RED=[1,.28,.18],THEM=[.55,.6,.7],BG=[.024,.024,.03],RIM=[0,3.05,0],RR=.232,BR=.121,G=9.8;
const SPOTS=[[0,4.3,'Free throw line'],[2.6,4.6,'Right elbow'],[-4.4,3.6,'Left wing'],[0,7.1,'Top of the arc'],[5.6,5.2,'Right wing, for three'],[-6.7,.7,'Left corner'],[1.6,8.9,'Two steps behind the arc'],[-3.6,10.4,'Far too deep'],[0,12.6,'The logo']];
const s={n:0,t:0,ph:'set',clock:5,slow:1,crowd:0,jump:0,buzz:0,pos:[0,0,4.3],ball:[0,1.3,4],v:[0,0,0],hold:0,net:0,cam:[0,2,8],look:[...RIM],foe:[0,0,1.4],tag:0};
let roar=PLAY.hum('bandpass',700,.35),low=PLAY.hum('lowpass',180,.8);
const spot=()=>{if(s.n<SPOTS.length)return SPOTS[s.n];const a=(Math.random()-.5)*2.3,d=7.4+Math.random()*(1.5+Math.min(5,(s.n-8)*.4));return[Math.sin(a)*d,Math.max(.6,Math.cos(a)*d),`${Math.round(d*3.28)} feet out`]},win=()=>Math.max(.045,.1-s.n*.005)*(close_()?.65:1),close_=()=>near_()<1.4;
function set(){const p=spot();s.at=p;s.pos=[p[0],0,p[1]];s.ph='set';s.force='';s.t=0;s.clock=5;s.slow=1;s.hold=0;s.meter=0;s.flick=[];s.net=0;s.buzz=0;s.hit=s.board=0;s.made=0;s.low=9;const d=V.norm([-p[0],0,-p[1]]);s.foe=V.add(s.pos,d,Math.max(3.1,Math.min(5.2,Math.hypot(p[0],p[1])-.9)));s.mark=[...s.pos];s.fl=0;s.jumped=0;PLAY.note(s.n?p[2]:'Down one, five seconds',s.n?`${many(s.n,'shot')} in a row`:hOn?'Raise one hand, then flick it up. A faster flick shoots harder':'Flick the mouse up at the rim, or hold Space and let go on the mark',s.n?2:3.6)}
set();
// the speed that drops it through the middle from here
function perfect(from){const x=RIM[0]-from[0],z=RIM[2]-from[2],d=Math.hypot(x,z),h=RIM[1]-from[1],a=(d<5?56:d<8?52:48)*Math.PI/180,v=Math.sqrt(G*d*d/(2*Math.cos(a)**2*(d*Math.tan(a)-h)));return[x/d*Math.cos(a)*v,Math.sin(a)*v,z/d*Math.cos(a)*v]}
const near_=()=>Math.hypot(s.foe[0]-s.pos[0],s.foe[2]-s.pos[2]);
// power 1 is exact. side 0 is straight
function release(power,side){if(s.ph!=='set'||s.clock<=0)return;const from=[...s.ball];from[1]=Math.max(from[1],2.15);s.ball=from;let v=perfect(from);const k=power,n=V.norm([-v[2],0,v[0]]);v=V.mul(v,k);v=V.add(v,n,side);s.v=v;s.ph='fly';s.ft=0;s.spin=0;s.contest=close_();s.mt=null;sfx(t=>rush(t,.12,.16,'highpass',1800));s.camfrom=[...s.cam];buzz()}
function meterUp(){if(s.ph!=='set')return;s.mt=s.mt??0}
const meterGo=()=>{if(s.mt==null||s.ph!=='set')return;if(s.mt<.28){s.mt=null;return PLAY.note('Hold it','Let go when it reaches the mark',1.4)}const m=s.meter,e=m-.8,w=win();s.mt=null;release(1+(Math.abs(e)<w?e*.08:Math.sign(e)*(.016+(Math.abs(e)-w)*.42)),(Math.random()-.5)*(Math.abs(e)<w?.02:.5))};
// nobody flicks alike, so your usual flick is the right strength and what counts is doing it the same way again
function even(k,v,first){const M=mine(),a=M[k]||lim(v,first*.3,first*3);M[k]=lim(mix(a,v,.25),first*.3,first*3);return v/a*1.15}
// a swipe or a wrist flick: how fast it went up, and which way it leaned
function flick(up,over){const p=lim(up,.35,2.4),e=p-1.15,w=win()*3.6;s.force=`Power ${Math.round(up/1.15*100)}% of your usual flick, ${Math.abs(e)<w?Math.abs(e)<.12?'right on':'close enough':e<0?'too soft':'too hard'}`;const M=mine(),L=over-(M.lean||0),A=Math.abs(L);M.lean=lim(mix(M.lean||0,over,.25),-.45,.45);release(1+(Math.abs(e)<w?e*.02:Math.sign(e)*(.014+(Math.abs(e)-w)*.13)),(A<.3?L*.1:Math.sign(L)*(.03+(A-.3)*.7))*(1+Math.hypot(s.pos[0],s.pos[2])*.03))}
function physics(h){const b=s.ball,v=s.v;v[1]-=G*h;for(let i=0;i<3;i++)b[i]+=v[i]*h;
 const bounce=(n,e)=>{const d=V.dot(v,n);if(d<0){for(let i=0;i<3;i++)v[i]-=n[i]*d*(1+e);return-d}return 0};
 // the iron
 const r=Math.hypot(b[0],b[2])||1e-6,q=[b[0]/r*RR,RIM[1],b[2]/r*RR],w=V.sub(b,q),d=V.len(w);if(d<BR+.009){const n=V.mul(w,1/d);s.ball=V.add(q,n,BR+.009);const i=bounce(n,.52);if(i>.6){s.hit++;s.rim=1;sfx(t=>{tone(t,410,400,.35,Math.min(.3,i*.07),'triangle');tone(t,1130,1110,.25,Math.min(.14,i*.03))})}}
 // the glass
 const B=s.ball;if(B[2]-BR<-.38&&B[2]>-.62&&Math.abs(B[0])<.93&&B[1]>2.86&&B[1]<4){B[2]=-.38+BR;const i=bounce([0,0,1],.62);if(i>.4){s.board++;sfx(t=>{tone(t,150,95,.16,.5);rush(t,.05,.2,'bandpass',900)})}}
 // through it
 if(!s.made&&v[1]<0&&B[1]<RIM[1]&&B[1]>RIM[1]-.22&&Math.hypot(B[0],B[2])<RR-.02){s.made=1;s.net=1;s.clean=!s.hit&&!s.board;score()}
 if(s.made&&B[1]>RIM[1]-.5&&B[1]<RIM[1]){v[0]*=.982;v[2]*=.982;v[1]*=.99;const m=Math.hypot(B[0],B[2]);if(m>.13){B[0]*=.13/m;B[2]*=.13/m}}
 if(B[1]<BR){B[1]=BR;const i=bounce([0,1,0],.74);v[0]*=.93;v[2]*=.93;if(i>.5){sfx(t=>tone(t,120,62,.11,Math.min(.5,i*.09)));if(!s.made)miss()}}}
function score(){s.n++;s.won=0;const n=s.n;sfx(t=>rush(t,.32,.42,'bandpass',3400,.7,.02));setTimeout(()=>{if(PLAY.game()!==me)return;s.crowd=1;s.jump=1;burst([0,3.4,-1],300,6,LINE,{s:.05,l:2.2,g:-3});burst([0,3.4,-1],200,5,RED,{s:.05,l:2.4,g:-3});buzz()},140);s.ph='made';s.mt2=0;PLAY.record('buzzer',n);PLAY.note(s.clean?'Nothing but net':s.board?'Off the glass':'It drops',`${n} in a row${n===PLAY.best('buzzer')&&n>1?', your best':''}`,2.6)}
function miss(){if(s.ph==='lost')return;s.ph='lost';s.lt=0;s.crowd=.12;const d=V.sub(s.ball,RIM);s.why=s.contest?'Contested':s.hit?'Off the iron':s.board?'Off the glass':Math.hypot(d[0],d[2])>1.5?'Nothing there':'Just missed'}
function step(raw){s.t+=raw;s.T=(s.T||0)+raw;const flying=s.ph==='fly',toRim=flying?V.len(V.sub(s.ball,RIM)):9;
 // time runs slowly once the ball is away, and almost stops at the rim
 s.slow=near(s.slow,flying?(toRim<.95?.24:.5):s.ph==='made'&&s.mt2<.5?.3:1,flying?7:5,raw);me.slow=s.slow;const dt=raw*s.slow;
 if(s.clock>0&&s.ph!=='made'&&s.t>(s.n?.9:1.8)){const was=Math.ceil(s.clock);s.clock=Math.max(0,s.clock-(flying?raw*.75:raw));if(Math.ceil(s.clock)<was&&s.clock>0)sfx(t=>tone(t,880,880,.05,flying?.03:.1,'square'));if(!s.clock){s.buzz=1;sfx(t=>{for(const f of[196,247])tone(t,f,f,.9,flying?.06:.13,'sawtooth',.01)});if(s.ph==='set'){s.ph='lost';s.lt=0;s.why='Too late';s.ball=V.add(s.ball,[0,-.1,0]);s.v=[0,0,0]}}}s.buzz=Math.max(0,s.buzz-raw*.6);
 if(s.ph==='set'){const L=PLAY.held('ArrowLeft','a')?-1:PLAY.held('ArrowRight','d')?1:0,to=V.norm([-s.pos[0],0,-s.pos[2]]),sd=[-to[2],0,to[0]];s.side=near(s.side||0,L,9,raw);s.pos=V.add(s.pos,sd,s.side*3.1*raw);s.pos[0]=lim(s.pos[0],-7.2,7.2);s.pos[2]=lim(s.pos[2],.5,13.4);
  if(s.mt!=null){s.mt+=raw;const f=(s.mt/1.05)%2;s.meter=f<1?ease(f)*.25+f*.75:2-f}else s.meter=near(s.meter,0,14,raw);
  // the defender runs at you once the clock starts
  if(s.t>(s.n?.9:1.8)){for(let i=0;i<3;i++)s.mark[i]=near(s.mark[i],s.pos[i],2.6,raw);/* he follows where you were a moment ago, so a step gets you open */const w=V.sub(s.mark,s.foe),d=Math.hypot(w[0],w[2]);if(d>1.1){const k=Math.min(d-1.05,(1.05+Math.min(1.5,s.n*.12))*raw);s.foe=V.add(s.foe,V.norm([w[0],0,w[2]]),k);s.fl+=k}}
  const bob=Math.sin(s.t*2.2)*.012,up=Math.max(s.grab||0,s.mt!=null?ease(s.meter):0,s.ready||0);s.ball=V.add(V.add(V.add(s.pos,to,.5),sd,.09),[0,1,0],mix(1.47,2.03,up)+bob);s.lift=up;s.crowd=near(s.crowd,.55+.4*(1-s.clock/5),2,raw)}
 else{const n=Math.max(1,Math.ceil(dt*400));for(let i=0;i<n;i++)physics(dt/n);s.spin+=dt*9}
 if(flying){s.ft+=dt;s.crowd=near(s.crowd,0,9,raw);if(s.ft<.35)s.jumped=Math.sin(Math.min(1,s.ft/.55)*Math.PI);if(s.ball[1]<2&&s.v[1]<0)miss();if(s.ft>6)miss()}else s.jumped=near(s.jumped||0,0,6,raw);
 if(s.ph==='made'){s.mt2+=raw;s.crowd=near(s.crowd,s.mt2<2?1:.5,3,raw);if(s.mt2>2.9)set()}if(s.ph==='lost'){s.lt+=raw;if(s.lt>1.25&&!PLAY.ended())PLAY.over(s.why,s.n?`${many(s.n,'shot')} in a row${s.n>=PLAY.best('buzzer')?', your best run':`. Your best is ${PLAY.best('buzzer')}`}`:PLAY.best('buzzer')?`Your best is ${PLAY.best('buzzer')} in a row`:'Shoot before the clock runs out')}
 s.net=Math.max(0,s.net-dt*1.4);s.rim=Math.max(0,(s.rim||0)-raw*3);s.jump=near(s.jump,s.ph==='made'?1:.12*s.crowd,3,raw);if(PLAY.ac()){roar.to(s.crowd*.34,500+s.crowd*500);low.to(s.crowd*.3)}
 camera(raw);PLAY.set('p1',s.clock>0?s.clock.toFixed(1):'0.0');PLAY.set('p2',s.ph!=='set'&&s.force?s.force:hOn&&s.ph==='set'&&!(s.T-s.seen<.6)?'Show the camera one hand':hOn&&s.ph==='set'&&s.hy>.72?'Raise your hand, then flick it up':s.ph==='set'&&near_()<1.6?'Covered. Step aside with A and D':s.n?`${s.n} in a row`:PLAY.best('buzzer')?`Best ${PLAY.best('buzzer')}`:'')}
const bob_=()=>Math.sin(s.t*2.2)*.008+Math.abs(Math.sin(s.t*7))*.018*Math.min(1,Math.abs(s.side||0));
function camera(dt){const to=V.norm([-s.pos[0],0,-s.pos[2]]),sd=[-to[2],0,to[0]];let e,l;if(s.ph==='set'){e=V.add(V.add(V.add(s.pos,to,-.2),sd,-.03),[0,1,0],1.76-.05*(1-(s.lift||0))+bob_());l=V.add(RIM,[0,1,0],-.55-.25*(s.lift||0));if(s.t<dt*2)s.cam=e,s.look=l}else if(s.ph==='fly'){const k=ease(s.ft/1.1);e=V.add(V.mix(s.camfrom,V.add(RIM,V.add(V.mul(to,-2.3),sd,1.35)),k*.92),[0,1,0],-.55*k);l=V.mix(s.ball,RIM,.35)}else{const a=(s.mt2||s.lt||0)*.25;e=V.add(V.add(RIM,V.add(V.mul(to,-2.6),sd,1.5+a)),[0,1,0],-.9);l=s.ph==='made'?V.add(RIM,[0,-.35,0]):V.mix(RIM,s.ball,.1)}
 const k=1-Math.exp(-dt*(s.ph==='set'?6:5));for(let i=0;i<3;i++){s.cam[i]+=(e[i]-s.cam[i])*k;s.look[i]+=(l[i]-s.look[i])*(1-Math.exp(-dt*8))}const j=(s.jump>.5?.012:0);aim([s.cam[0]+Math.sin(s.t*31)*j,s.cam[1]+Math.sin(s.t*37)*j,s.cam[2]],s.look)}
const lens=()=>{cam.f=H*(s.ph==='set'?1.02:1.08)};
const me={step,lens,tag:s,slow:1,meterUp,re:set,near_,win,
 down(x,y){s.md={x,y};s.fk=[[performance.now(),x,y]];s.grab=0;meterUp();s.byMouse=1},
 move(x,y){if(!s.md||!s.fk)return;const n=performance.now();s.fk.push([n,x,y]);s.fk=s.fk.filter(q=>n-q[0]<240);if(s.md.y-y>H*.022)s.mt=null,s.md.f=1;if(s.md.f)s.grab=lim((s.md.y-y)/(H*.25),0,1)},
 up(x,y,b,lost){if(!s.md)return;const k=s.fk||[];s.md=null;if(lost){s.mt=null;s.grab=0;return}if(s.mt!=null)return meterGo();s.grab=0;let up=0,ov=0;
  // the fastest 40 thousandths of a second of the flick, so letting go early or late makes no difference
  for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++){const d=(k[j][0]-k[i][0])/1000;if(d<.036)continue;const u=(k[i][2]-k[j][2])/H/d;if(u>up){up=u;ov=(k[j][1]-k[i][1])/H/d}break}if(up>.5)flick(even('flick',up,2.8),ov/Math.max(.5,up));else PLAY.note('Flick up','Faster, and let go at the top',1.4)},
 key(k,on){if(k===' '||k==='ArrowUp')on?meterUp():meterGo()},
 // a wrist flick: the hand rises fast and then stops
 hands(L){const h=L.find(q=>!q.miss);if(!h)return;const n=performance.now();s.seen=s.T;s.hy=h.y/H;s.hk=(s.hk||[]).filter(q=>n-q[0]<260);s.hk.push([n,h.x,h.y]);s.ready=near(s.ready||0,lim(1.25-h.y/H*1.3,0,1),.5,1);if(s.ph!=='set'||s.hk.length<3)return;const k=s.hk,v=i=>{const j=Math.max(0,i-2);return(k[j][2]-k[i][2])/H/Math.max(.024,(k[i][0]-k[j][0])/1000)};let top=0,at=0;for(let i=1;i<k.length;i++)if(v(i)>top){top=v(i);at=i}if(top>.95&&v(k.length-1)<top*.55){const a=k[Math.max(0,at-1)],b=k[at];flick(even('wrist',top,1.9),(b[1]-a[1])/Math.max(20,a[2]-b[2])*.5);s.hk=[]}},
 order:q=>/^shoot(?: it)?$/.test(q)?()=>{s.meter=.8;s.mt=0;meterGo();return''}:null,done:()=>s.lt>6};return me};
