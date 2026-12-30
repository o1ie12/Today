/* The games in Play that move: Worm rider, Web swing and Buzzer beater. These are the rules; the pictures are made in real/. */

/* ---------- Worm rider ----------
   You wait on a dune. The worm comes, you hook it as it passes, and then you ride. Hold and it stays up, let go and it dives; out of a dive it leaps, and you leave its back.
   It grows by what it swallows, a storm comes after you, a second worm goes for the tail, and the desert changes as you get further out. */
PLAY.MADE.worm=o=>{const {V,lim,mix,ease,near,cam,dune,land,aim,bit,burst,sfx,tone,rush,note}=PLAY;
const R=9,LEN=230,LONG=330,SP=1.5,RIDE=30,SAND=[.93,.7,.42],HOT=[1,.42,.16],PALE=[1,.95,.84],DARK=[.35,.2,.1];
const s={t:0,mode:'call',a:Math.PI,x:R+5.5,z:o.again?-190:-330,sp:46,trail:[],run:0,steer:0,bal:0,bv:0,pull:false,spice:0,eaten:0,size:1,len:LEN,gust:0,gt:4,gw:0,strikes:[],flash:0,got:new Set(),mt:0,rider:[0,0,0],rv:[0,0,0],shake:0,miss:0,thump:0,bore:0,
 Y:0,vy:0,charge:0,burst:0,hid:0,air:1,lift:0,rvy:0,hop:0,ts:1,boost:0,wall:360,ru:RIDE,jy:0,jv:0,run_:0,gaps:null,sink:999,flat:0,foe:null,ft:14,place:0,dist:0,rel:0,L:[0,0,0,0]};
/* the body follows the way the head went, up and down as well, so a dive or a jump runs through it from front to back */
const smooth=(x,z)=>(dune(x,z)*2+dune(x+8,z)+dune(x-8,z)+dune(x,z+8)+dune(x,z-8))/6,REST=.34*R;
for(let i=Math.ceil((LONG+30)/SP);i>=0;i--){const z=s.z-i*SP;s.trail.push([s.x,z,smooth(s.x,z)+REST])}s.Y=smooth(s.x,s.z)+REST;
let rings=null,rkey='';const RINGS=()=>{const k=[Math.round(s.len),!!s.gaps].join();if(k===rkey)return rings;rkey=k;const L=[];for(let u=0;u<10;u+=.7)L.push(u);for(let u=10;u<62;u+=u>24&&u<48?.4:.7)L.push(u);for(let u=62;u<s.len;u+=s.gaps&&u<138?.7:2.2)L.push(u);L.push(s.len);return rings=L};
const eye=[0,dune(0,0)+2.3,0],look=[s.x,8,-80];
let wind=PLAY.hum('bandpass',500,.6),deep=PLAY.hum('lowpass',70,1.2),howl=PLAY.hum('lowpass',160,.7);
/* what stands in each square of the desert. it depends on the place, and it is always the same */
const cells=new Map(),cell=(i,j)=>{const k=i+','+j;let c=cells.get(k);if(c!==undefined)return c;const r=(a)=>{const v=Math.sin(i*127.1+j*311.7+a*74.7)*43758.5453;return v-Math.floor(v)},x=(i+.2+.6*r(1))*92,z=(j+.2+.6*r(2))*92,q=r(3),L=land(x,z);c=null;
 const rock=(a,h)=>({k,rock:1,x,z,r:a,h,v:r(6)*3|0}),food=(what,a)=>({k,food:what,x,z,r:a,ang:r(7)*6.28}),spice={k,x,z,r:11};
 if(Math.hypot(x,z)>210){if(L[0]>.5)c=q<.62?{...rock(17+r(4)*9,62+r(5)*46),mesa:1}:q<.76?food('arch',9):q>.9?spice:null;else if(L[1]>.5)c=q<.20?food('wreck',9):q>.84?spice:null;else if(L[2]>.5)c=q<.46?food('tower',6+r(4)*2):q<.62?{k,rock:1,dome:1,x,z,r:13+r(4)*6,h:16,v:0}:q>.88?spice:null;else if(L[3]>.5)c=q<.22?rock(7+r(4)*11,14+r(5)*30):q<.40?food('rig',8):q>.78?spice:null;
  else c=q<.24?rock(7+r(4)*11,14+r(5)*30):q<.36?food('rig',8):q<.42?food('wreck',9):q<.47?food('arch',9):q>.82?spice:null}
 cells.set(k,c);if(cells.size>900)cells.clear();return c};
const round_=(x,z,m)=>{const a=Math.round(x/92-.5),b=Math.round(z/92-.5),L=[];for(let i=a-m;i<=a+m;i++)for(let j=b-m;j<=b+m;j++){const c=cell(i,j);if(c)L.push(c)}return L};
// where the body is, u metres behind the mouth. a smooth curve goes through the trail, and past its last point it carries on the way the head is going
const at_=i=>{const L=s.trail,n=L.length-1;if(i<=n)return L[Math.max(0,i)];const q=(i-n+(s.laid||0))*SP-s.run;return[s.x+Math.sin(s.a)*q,s.z-Math.cos(s.a)*q,s.Y+s.vy/Math.max(10,s.sp)*q]},
 along=u=>{const f=s.trail.length-1-(s.laid||0)+(s.run-u)/SP,i=Math.floor(f),k=f-i,a=at_(i-1),b=at_(i),c=at_(i+1),d=at_(i+2),g=j=>b[j]+.5*k*(c[j]-a[j]+k*(2*a[j]-5*b[j]+4*c[j]-d[j]+k*(3*(b[j]-c[j])+d[j]-a[j])));return[g(0),g(1),g(2)]};
const gapAt=u=>{let g=0;if(s.gaps)for(const q of s.gaps)g=Math.max(g,Math.exp(-(((u-q)/1.7)**4)));return g*s.flat};
const girth=u=>R*s.size*(u<9?.72+.28*Math.sqrt(u/9):u>s.len-70?Math.max(.12,(s.len-u)/70)**.7:1)*(1-.42*gapAt(u));
function mid(u){const [x,z,y]=along(u),w=Math.max(0,(u-46)/60)*(1-s.flat),call=s.mode==='call'?Math.exp(-u*u/500)*(10+7*ease((s.z+190)/170)):0;return[x,y+call+Math.sin(u*.062-s.t*1.1)*R*Math.min(.95,w)-w*1.1-Math.max(0,u-s.sink)**1.3*.22,z]}
const frames=()=>{const L=RINGS().map(u=>({u,c:mid(u)}));L.forEach((q,i)=>{const a=L[Math.max(0,i-1)].c,b=L[Math.min(L.length-1,i+1)].c;q.T=V.norm(V.sub(a,b));q.X=V.norm(V.cross(q.T,[0,1,0]));q.N=V.cross(q.X,q.T);q.r=girth(q.u)});return L};
// the place on its back where you stand. p is you, base is the skin under you
const seat=()=>{const u=s.ru,c=mid(u),a=mid(u-3),b=mid(u+3),T=V.norm(V.sub(a,b)),X=V.norm(V.cross(T,[0,1,0])),N=V.cross(X,T),g=s.bal*1.05,r=girth(u)/(1-.42*gapAt(u))*1.03,base=V.add(V.add(c,N,Math.cos(g)*r),X,Math.sin(g)*r);return{p:V.add(base,[0,1,0],s.lift+s.jy),base,T,X,N,O:V.add(V.mul(N,Math.cos(g)),X,Math.sin(g))}};
const side_=()=>[Math.cos(s.a),Math.sin(s.a)],boom=(v=.6)=>sfx(t=>{rush(t,.8,.5*v,'lowpass',240);tone(t,90,30,.7,.6*v)});
function lose(why,line){if(s.mode==='lost')return;const q=seat();s.mode='lost';s.lt=0;s.why=why;s.line=line;s.rider=[...q.p];s.rv=V.add(V.mul(q.T,s.sp*.55),V.add([0,9,0],q.X,Math.sign(s.bal||1)*6));s.shake=1;boom(1);buzz();wind.to(.05);deep.to(.1);howl.to(0)}
function press(){if(s.mode==='call'){const on=s.z>4&&s.z<RIDE+52;if(!on)return note(s.z<=4?'Not yet':'It is gone','',1);s.mode='ride';s.mt=0;s.from=[0,dune(0,0),0];s.dist=0;s.ts=1;note('You are on','Hold to stay up. Let go and it dives. Arrows or the mouse steer',5);sfx(t=>{rush(t,.12,.6,'highpass',2500);tone(t,240,60,.3,.5)});buzz()}
 else if(s.run_===2&&s.jy<=0&&s.trip<=0){s.jv=7.4;s.jy=.01;sfx(t=>rush(t,.12,.25,'highpass',1800))}}
/* the head: held up it runs along the sand, let go it dives, and it comes out of a dive faster than it went in */
function rise(dt,hold){const g=smooth(s.x,s.z),gv=lim((g-(s.g0??g))/Math.max(dt,1e-3),-14,14),top=g+REST,was=s.Y,down=top-s.Y;s.g0=g;s.deep=down;
 if(down<-2.5){s.vy-=15*(1-.42*s.L[3])*dt;s.burst=0;s.charge=0}
 else if(hold){if(down>5&&s.charge>.45){s.burst=1;s.vy=near(s.vy,13+Math.min(9,s.charge*3.4)+Math.max(0,gv)*.8,3.4,dt)}else if(s.burst){}else s.vy=near(s.vy,lim((top-s.Y)*2.4,-14,11)+gv,7,dt)}
 else{s.burst=0;s.vy=near(s.vy,lim((g-2.7*R-s.Y)*1.4,-13,8)+gv*.6,2.6,dt)}
 s.Y+=s.vy*dt;if(down>1.1*R)s.charge=Math.min(3.2,s.charge+dt);
 if((was<g)!==(s.Y<g)&&Math.abs(s.vy)>7&&s.mode==='ride'){burst([s.x,g+1,s.z],s.vy>0?380:200,s.vy>0?20:13,SAND,{s:.38,l:1.8});s.shake=Math.max(s.shake,.55);boom(s.vy>0?1:.6)}}
/* a second worm. it comes as a ridge in the sand, lunges at you from the side, and if you do not deal with it, goes for the tail */
const foe={say:q=>note(q,'Turn into it, dive under it, or lead it past a rock',3),
 come(){s.foe={side:Math.random()<.5?-1:1,off:72,fwd:-120,Y:-40,x:0,z:0,trail:[],rem:0,st:'ridge',t:0,hits:0,len:150,size:.86,dep:1.12};foe.put();const f=s.foe;for(let i=120;i>=0;i--)f.trail.push([f.x-Math.sin(s.a)*i*SP,f.Y,f.z+Math.cos(s.a)*i*SP]);note('Something is moving beside you','',2.6);sfx(t=>tone(t,48,30,1.6,.5))},
 put(){const f=s.foe,[X,Z]=side_();f.x=s.x+Math.sin(s.a)*f.fwd+X*f.side*f.off;f.z=s.z-Math.cos(s.a)*f.fwd+Z*f.side*f.off;f.Y=smooth(f.x,f.z)+REST-f.dep*R},
 mid(u){const f=s.foe,L=f.trail,n=L.length-1,q=n-(u-f.rem)/SP;if(u<=f.rem){const k=f.rem?u/f.rem:0;return V.mix([f.x,f.Y,f.z],L[n],k)}const i=Math.max(0,Math.floor(q));return V.mix(L[i],L[Math.min(n,i+1)],lim(q-i,0,1))},
 frames(){const f=s.foe,L=[];for(let u=0;u<=f.len;u+=u<12?1:2.6)L.push({u,c:foe.mid(u)});L.forEach((q,i)=>{const a=L[Math.max(0,i-2)].c,b=L[Math.min(L.length-1,i+2)].c;q.T=V.norm(V.sub(a,b));q.X=V.norm(V.cross(q.T,[0,1,0]));q.N=V.cross(q.X,q.T);q.c=[q.c[0],q.c[1]+Math.sin(q.u*.08-s.t*1.6)*1.6*Math.min(1,q.u/30),q.c[2]];q.r=R*f.size*(q.u<9?.72+.28*Math.sqrt(q.u/9):q.u>f.len-60?Math.max(.12,(f.len-q.u)/60)**.7:1)});return L},
 beat(why,line){const f=s.foe;f.st='gone';f.t=0;s.boost=1;s.eaten++;s.shake=.8;note(why,line,2.4);burst([f.x,f.Y+4,f.z],420,18,HOT,{s:.3,l:1.5});boom(1);buzz()},
 step(dt){const f=s.foe;f.t+=dt;const near_=()=>s.mode==='ride'&&!s.run_&&s.lift<=0&&!s.hid,over=s.deep>1.05*R||s.deep<-7;
  if(f.st==='ridge'){f.fwd=near(f.fwd,24,.9,dt);f.off=near(f.off,42,.8,dt);if(f.t>4.4&&near_()){f.st='up';f.t=0;foe.say(`It is on your ${f.side>0?'right':'left'}`);sfx(t=>{tone(t,70,140,.9,.4,'sawtooth');rush(t,1,.3,'bandpass',500)});burst([f.x,smooth(f.x,f.z)+1,f.z],260,15,SAND,{s:.34,l:1.5})}}
  else if(f.st==='up'){f.dep=near(f.dep,-.25,3,dt);f.fwd=near(f.fwd,26,1.5,dt);f.off=near(f.off,40,2,dt);if(f.t>1.7){f.st='lunge';f.t=0;f.o0=f.off}}
  else if(f.st==='lunge'){const k=lim(f.t/.95,0,1),in_=R*(s.size+f.size)*.92;f.off=mix(f.o0,in_-2,k*k);f.fwd=near(f.fwd,-RIDE*.5,2,dt);if(f.off<=in_){if(over){f.st='cross';f.t=0;f.o0=f.off;note(s.deep>0?'It went over you':'It went under you','',1.6)}else if(s.steer*f.side>.4)foe.beat('You broke it','It will not be back soon');else{f.st='back';f.t=0;f.hits++;s.bv-=f.side*2.1;s.shake=1;note('Hold on','Turn into it next time',1.8);boom(1);buzz();burst([(f.x+s.x)/2,s.Y+4,(f.z+s.z)/2],180,14,SAND,{s:.3,l:1.2})}}}
  else if(f.st==='cross'){f.off=near(f.off,-40,2.2,dt);f.dep=near(f.dep,s.deep>0?-.4:1.2,3,dt);if(f.off<-30){f.side*=-1;f.off*=-1;f.hits++;f.st='back';f.t=0}}
  else if(f.st==='back'){f.off=near(f.off,42,1.6,dt);f.dep=near(f.dep,.5,1.5,dt);f.fwd=near(f.fwd,24,1,dt);if(f.hits>=2&&f.t>1.4){f.st='tail';f.t=0;note('It is going for the tail','',2)}else if(f.hits<2&&f.t>2.6&&near_()){f.st='up';f.t=0;foe.say(`Again, from the ${f.side>0?'right':'left'}`)}}
  else if(f.st==='tail'){f.fwd=near(f.fwd,-s.len*.8,1.5,dt);f.off=near(f.off,14,1,dt);f.dep=near(f.dep,.2,2,dt);if(f.t>2.4&&near_()&&s.L[2]<.5){f.st='bite';f.t=0;dash.start()}}
  else if(f.st==='bite'){f.fwd=-(s.sink<400?Math.min(s.len*.8,s.sink+14):s.len*.8);f.off=near(f.off,3,2,dt);f.dep=near(f.dep,.5,2,dt)}
  else if(f.st==='gone'){f.dep+=dt*1.1;f.fwd-=dt*26;f.off+=dt*9;if(f.t>3.2){s.foe=null;s.ft=20+Math.random()*14;return}}
  foe.put();const L=f.trail,l=L.at(-1),d=Math.hypot(f.x-l[0],f.z-l[2]);if(d>=SP){const m=Math.min(40,Math.floor(d/SP));for(let i=1;i<=m;i++)L.push(V.mix(l,[f.x,f.Y,f.z],i*SP/d));while(L.length>f.len/SP+20)L.shift()}{const l=L.at(-1);f.rem=Math.hypot(f.x-l[0],f.z-l[2])}
  if(f.st==='up'||f.st==='lunge'||f.st==='back')for(const c of round_(f.x,f.z,1))if(c.rock&&Math.hypot(c.x-f.x,c.z-f.z)<c.r+R*.6){foe.beat('It hit the rock','That was a good line');break}}};
/* the tail has been bitten: you are thrown back along the body, and run for the head while the sand takes it from behind */
const dash={start(){s.run_=1;s.rt=0;s.trip=0;s.falls=0;s.gaps=[112,98.5,85,71,58,45].map(u=>u+(Math.random()-.5)*3);s.shake=1;s.bv=0;note('It has the tail. Run','Space, click or pinch jumps the gaps',3.2);boom(1);buzz()},
 step(dt){s.rt+=dt;s.bal=near(s.bal,0,3,dt);s.bv=0;s.flat=near(s.flat,1,3,dt);if(s.run_===1){const k=lim(s.rt/1.25,0,1);s.ru=mix(RIDE,126,ease(k));s.jy=Math.sin(k*Math.PI)*6;if(k>=1){s.run_=2;s.jy=0;s.jv=0;s.sink=152;s.shake=.6}return}
  if(s.jy>0||s.jv>0){s.jv-=20*dt;s.jy=Math.max(0,s.jy+s.jv*dt);if(!s.jy)s.jv=0}s.trip-=dt;const v=s.trip>0?2.2:11.2;s.ru-=v*dt;s.sink-=9.6*dt;
  if(s.trip<=0&&s.jy<=.12&&s.gaps.some(g=>Math.abs(s.ru-g)<1.15)){s.falls++;if(s.falls>1)return lose('Between the rings','Jump just before the gap');s.trip=.62;const g=s.gaps.find(g=>Math.abs(s.ru-g)<1.15);s.ru=g-1.9;s.jy=.6;s.jv=2;s.shake=.7;note('Careful','One more fall and you are off',1.5);buzz();sfx(t=>tone(t,120,50,.3,.5))}
  if(s.ru>s.sink-2)return lose('It pulled you under','Do not stop running');
  if(s.ru<=RIDE){s.ru=RIDE;s.run_=0;s.jy=s.jv=0;s.gaps_=1;s.boost=1.3;s.eaten++;if(s.foe){s.foe.st='gone';s.foe.t=0}note('Back on the hooks','It let go. Now get away',2.4);sfx(t=>{rush(t,.12,.6,'highpass',2500);tone(t,240,480,.3,.4)});buzz()}}};
const NAMES=['The dunes','The canyon','The salt flat','The buried city','Night'],LINES=['','Narrow. Dive under what you cannot get round','Fast and slippery, and too hard to dive','It can swallow the towers, but not the domes','Two moons. You will fly further'];
function step(dt){const d0=dt,lost=s.mode==='lost',L=s.L=land(s.x,s.z);
 {const q=s.mode==='ride'&&s.lift>0?mix(.42,1,lim(Math.abs(s.rvy)/11,0,1)):1;s.ts=near(s.ts,q,6,dt);me.slow=lost?.4:s.ts;dt*=lost?.4:s.ts}s.t+=dt;
 if(s.mode==='call'){s.sp=near(s.sp,s.z>-60?30:46,2,dt);s.thump-=dt;if(s.thump<0&&s.z<0){s.thump=.62;s.beat=s.t;sfx(t=>tone(t,62,34,.22,.5))}
  if(s.z>RIDE+60&&s.miss===0){s.miss=1;note('Missed it','It is coming round again',2);setTimeout(()=>{if(PLAY.game()===me&&s.mode==='call')PLAY.again()},1500)}
  if(s.t>1.2&&!s.told){s.told=1;note('Wait for it','Press Space, click or pinch as it passes you',5)}if(s.z>4&&!s.now){s.now=1;note('Now','',1.4);buzz()}}
 const I=s.I=s.mode==='call'?0:1.15*ease((70-s.wall)/140);let hold=true;
 if(s.mode==='ride'){s.mt+=dt;const kl=PLAY.held('ArrowLeft','a'),kr=PLAY.held('ArrowRight','d'),keys=s.mouse||s.grip&&performance.now()-s.gripAt<1500||PLAY.held(' ','ArrowUp','w');if(keys)s.vox=null;const pull=s.vox??keys;s.pull=!!pull;s.rel=pull?0:s.rel+dt;
  const salt=L[1]>.5;hold=pull||s.rel<.16||s.mt<3.6||s.lift>0||s.run_>0||salt;
  const want=kl||kr?(kr?1:0)-(kl?1:0):s.aim??0;let st=want;
  if(s.run_){st=0;for(const c of round_(s.x,s.z,2)){if(!c.rock)continue;const dx=c.x-s.x,dz=c.z-s.z,f=dx*Math.sin(s.a)-dz*Math.cos(s.a),q=dx*Math.cos(s.a)+dz*Math.sin(s.a);if(f>0&&f<130&&Math.abs(q)<c.r+R+9)st=q>0?-1:1}}
  s.steer=near(s.steer,st,(kl||kr?4:7)*mix(1,.32,L[1]),dt);s.boost=Math.max(0,s.boost-dt/3.2);
  const cruise=27+Math.min(9,s.dist/320)+Math.min(9,s.eaten*1.1)+L[1]*9+s.hid*4+Math.min(1,s.boost)*9;s.sp=near(s.sp,cruise,1.4,dt);
  s.a+=s.steer*.62/(1+.06*Math.min(8,s.eaten))*(s.deep<-3?.25:1)*dt;
  // the storm comes from where you started, so left alone the worm slowly turns away from there, and on to the next place
  if(Math.abs(s.steer)<.25&&Math.hypot(s.x,s.z)>60){const w=Math.sin(Math.atan2(s.x,-s.z)-s.a);s.a+=lim(w*2,-1,1)*.13*dt}
  // the storm comes after you. it is slower than a worm that eats
  s.wall=lim(s.wall+(s.sp*(1-.25*Math.abs(s.steer))-(s.dist<250?20:29.5+Math.min(15,s.dist/210)))*dt,-90,380);
  if(s.wall<150&&!s.w1){s.w1=1;note('The storm is behind you','Eat, or dive, to get away from it',3)}if(s.wall<0&&!s.w2){s.w2=1;note('You are in the storm','Turn the way it pushes you. Steer by the lightning',3)}if(s.wall>90&&s.w2){s.w2=0;note('You are out of it','',2)}if(s.wall>240)s.w1=0;
  s.gt-=dt;if(I>.3&&s.gt<0&&!s.gw){s.gw=Math.random()<.5?-1:1;s.ga=0;sfx(t=>rush(t,1.5,.28*I,'bandpass',900,.5,.5))}if(s.gw){s.ga+=dt;s.gust=s.hid>.5?0:s.ga<.8?0:s.gw*3.3*Math.min(1.1,I)*Math.sin(Math.min(1,(s.ga-.8)/1.3)*Math.PI);if(s.ga>2.1){s.gw=0;s.gust=0;s.gt=(2.8+Math.random()*2.6)/(.6+I*.6)}}
  rise(dt,hold);s.flat=s.run_?s.flat:near(s.flat,0,1.5,dt);if(!s.run_){s.sink=s.sink>s.len+20?999:s.sink+60*dt;if(s.gaps&&s.flat<.02)s.gaps=null}
  if(s.run_)dash.step(dt);if(s.mode==='lost')return;
  /* you, on its back. when it drops away faster than you fall, you leave it */
  const lift=s.lift;s.lift=0;const jy=s.jy;s.jy=0;const q=seat();s.lift=lift;s.jy=jy;const sy=q.p[1],sv=(sy-(s.sy??sy))/Math.max(dt,1e-3),gr=dune(q.p[0],q.p[2]);s.sy=sy;
  if(!s.run_){if(s.lift<=0){if(!s.hop&&s.mt>3&&sy-gr>R*s.size+8.5&&sv<4&&sv>-6){s.hop=1;s.ry=sy;s.rvy=Math.max(sv,1)+2.6;s.lift=.01;s.drift=(Math.random()<.5?-1:1)*(.28+.24*Math.random())*(1+.2*Math.min(3,s.hops||0));s.hops=(s.hops||0)+1;note('You are off its back','Steer to stay over it',2)}else if(sy-gr<R*s.size+3)s.hop=0;
    const calm=s.mt<2.5,acc=calm?-s.bal*3:-s.steer*1.5*Math.min(1.2,s.sp/30)*mix(1,.7,L[1])*(s.hid>.5?.5:1)+s.gust-s.bal*(1.9-.9*Math.min(1,I));s.bv+=(acc-s.bv*1.7)*dt}
   else{s.rvy-=(10.5-3.5*L[3])*dt;s.ry+=s.rvy*dt;s.lift=Math.min(11,s.ry-sy);s.bv=near(s.bv,s.drift+want*.95,4,dt);
    if(s.lift<=0){s.lift=0;s.shake=.8;boom(.7);buzz();if(Math.abs(s.bal)>.66)lose('Missed the landing','Steer back over its spine while you are in the air');else{const c=Math.abs(s.bal)<.24;note(c?'Clean landing':'You are back on','',1.3);if(c)s.boost=1.2;s.calm=.3;s.bv=0;burst(q.p,40,5,SAND,{s:.12})}}}
   s.bal+=s.bv*dt;if(s.calm>0){s.calm-=dt;s.bal*=Math.exp(-dt*2.4)}}
  if(s.mode==='lost')return;
  // under the sand there is no air
  const under=s.lift<=0&&!s.run_&&sy<gr-.4;s.hid=near(s.hid,under?1:0,under?9:7,dt);s.air=lim(s.air+(under?-dt/5.4:dt/1.4),0,1);if(under&&!s.und){sfx(t=>rush(t,.5,.5,'lowpass',300))}s.und=under;
  if(under&&s.air<.45&&s.gasp!==1){s.gasp=1;note('Come up','Hold Space, or pull',1.4)}if(s.air>.7)s.gasp=0;if(s.air<=0)return lose('No air left','You can stay under for about five seconds');
  s.dist+=s.sp*dt;if(Math.abs(s.bal)>1.02&&s.lift<=0)return lose('Thrown off',s.foe?.st==='back'&&s.foe.t<1.2?'It hit you while you were leaning':s.gust&&Math.sign(s.gust)===Math.sign(s.bal)?'The wind took you':'You turned harder than you could hold');
  const h=[s.x,s.z],g=s.g0;for(const c of round_(...h,1)){const d=Math.hypot(c.x-h[0],c.z-h[1]);
   if(c.rock){if(!s.run_&&d<c.r+R*.66&&s.deep<1.15*R&&s.Y-g<c.h){lose(c.dome?'Into the dome':'Into the rock','Go round it, or dive under it');burst([h[0],Math.max(g,s.Y)+4,h[1]],500,22,SAND,{s:.35,l:2})}}
   else if(s.got.has(c.k))continue;
   else if(c.food){if(d<c.r+R*s.size*.95&&s.deep<2.6*R&&s.Y-g<13){s.got.add(c.k);const up=s.deep>4&&s.vy>6;s.eaten+=up?2:1;s.boost=Math.max(s.boost,.7);s.shake=.75;note(up?'Swallowed from below':c.food==='tower'?'Through the tower':'Swallowed',up?'Counts twice':'Longer and faster, but slower to turn',1.5);burst([c.x,g+4,c.z],c.food==='rig'?300:240,17,c.food==='rig'?HOT:c.food==='wreck'?DARK:SAND,{s:.36,l:1.8});sfx(t=>{rush(t,.35,.7,'lowpass',500);tone(t,110,36,.5,.7);rush(t+.12,.6,.3,'bandpass',1500)});buzz()}}
   else if(d<c.r+R&&s.deep<2*R){s.got.add(c.k);s.spice++;s.air=1;s.bv*=.2;s.calm=.45;note('Spice','It steadies you',1.4);burst([c.x,dune(c.x,c.z)+1,c.z],420,17,HOT,{s:.26,l:1.7,g:-7});sfx(t=>{tone(t,420,840,.35,.18);tone(t+.08,630,1260,.4,.14)});buzz()}}
  if(s.mode==='lost')return;s.size=near(s.size,1+.035*Math.min(8,s.eaten),1.2,dt);s.len=near(s.len,LEN+Math.min(8,s.eaten)*10,1.2,dt);
  s.ft-=dt;if(!s.foe&&s.ft<0&&s.dist>330&&L[1]<.3&&!s.hid&&s.lift<=0)foe.come();
  // lightning looks for a place ahead of you. the ring shows it first
  s.bore-=dt*(I+L[1]*.5);if((I>.5||L[1]>.7&&s.wall<200)&&s.bore<0){s.bore=1.2+Math.random()*1.7;const q=85+Math.random()*45,w=(Math.random()-.5)*46;s.strikes.push({x:s.x+Math.sin(s.a)*q-Math.cos(s.a)*w,z:s.z-Math.cos(s.a)*q-Math.sin(s.a)*w,t:0})}
  let p=0;L.forEach((v,i)=>{if(v>.5)p=i+1});if(p!==s.place&&!s.foe){s.place=p;note(NAMES[p],LINES[p],3.4);sfx(t=>[196,247,294].forEach((f,i)=>tone(t+i*.1,f,f,1.8,.1,'sine',.3)))}}
 else rise(dt,true);
 if(s.foe)foe.step(dt);
 for(const q of s.strikes){q.t+=dt;if(q.t>1.25&&!q.hit){q.hit=1;s.flash=1;sfx(t=>{rush(t,.09,.7,'highpass',1800);rush(t+.05,1.6,.5,'lowpass',160,.8)});burst([q.x,dune(q.x,q.z),q.z],160,16,PALE,{s:.2,l:.9});if(s.mode==='ride'&&s.hid<.5&&!s.run_){const p=seat().p;if(Math.hypot(q.x-p[0],q.z-p[2])<10||s.deep<R&&Math.hypot(q.x-s.x,q.z-s.z)<11)lose('Struck','Keep out of the rings, or dive')}}}s.strikes=s.strikes.filter(q=>q.t<1.6);
 // inside the storm the sky lights up on its own as well
 if(I>.55&&s.mode==='ride'&&(s.sky=(s.sky??2)-dt)<0){s.sky=1.1+Math.random()*2.2;s.flash=Math.max(s.flash,.75);sfx(t=>rush(t+.25,1.4,.3,'lowpass',140,.8,.05))}s.flash*=Math.exp(-dt*4.5);
 const m=s.sp*dt;s.x+=Math.sin(s.a)*m;s.z-=Math.cos(s.a)*m;s.run+=m;while(Math.floor(s.run/SP)>(s.laid||0)){s.laid=(s.laid||0)+1;const q=s.run-s.laid*SP;s.trail.push([s.x-Math.sin(s.a)*q,s.z+Math.cos(s.a)*q,s.Y-s.vy/Math.max(10,s.sp)*q]);if(s.trail.length>LONG/SP+24)s.trail.shift()}
 spray(dt);if(PLAY.ac()){const h=s.hid;wind.to(s.mode==='call'?.05:(.07+.2*I)*(1-h*.9),420+s.sp*9+I*300);deep.to(s.mode==='call'?.9*ease(1-Math.abs(s.z-10)/260):lost?.12:.3+.6*h,60+s.sp*(1-h*.4));howl.to(lost||s.mode==='call'?0:.55*ease((200-s.wall)/220)*(1-h*.6),130+I*140)}
 camera(d0,dt);
 if(lost){s.lt+=d0;const g=dune(s.rider[0],s.rider[2])+.3;s.rv[1]-=15*dt;s.rider=V.add(s.rider,s.rv,dt);if(s.rider[1]<g){s.rider[1]=g;if(s.rv[1]<-3)burst(s.rider,60,5,SAND,{s:.12});s.rv=[s.rv[0]*.6,-s.rv[1]*.25,s.rv[2]*.6]}if(s.lt>1.7&&!PLAY.ended()){const d=Math.round(s.dist),r=PLAY.record('worm',d);PLAY.over(s.why,`${d.toLocaleString()} m${s.eaten?`, ${s.eaten} swallowed`:''}. ${r?'Your longest ride yet':s.line}`)}}
 PLAY.set('p1',s.mode==='call'?'':`${Math.round(s.dist).toLocaleString()} m`);PLAY.set('p2',s.mode!=='ride'?(PLAY.best('worm')?`Best ${PLAY.best('worm').toLocaleString()} m`:''):s.und?`Air ${Math.ceil(s.air*5.4)}`:s.gw&&s.ga<.9&&!s.hid?`Wind from the ${s.gw>0?'left':'right'}`:s.wall<0?'In the storm':s.wall<150?`Storm ${Math.round(s.wall/10)*10} m behind`:s.eaten?`${s.eaten} swallowed`:'')}
// sand thrown up where the body cuts through it
let sprayed=0;function spray(dt){sprayed+=dt*(s.mode==='lost'?260:760);const n=sprayed|0;sprayed-=n;for(let i=0;i<n;i++){const u=Math.random()<.45?Math.random()*14:Math.random()*110,c=mid(u),r=girth(u),h=dune(c[0],c[2]),k=(h-c[1])/r;if(Math.abs(k)>1)continue;const [ax,az]=along(u),[bx,bz]=along(u+2),l=Math.hypot(ax-bx,az-bz)||1,T=[(ax-bx)/l,(az-bz)/l],q=Math.random()<.5?-1:1,w=Math.sqrt(1-k*k)*r;bit([c[0]-T[1]*q*w,h+.2,c[2]+T[0]*q*w],[-T[1]*q*(3+Math.random()*7)+T[0]*s.sp*.25,3+Math.random()*(u<14?11:6),T[0]*q*(3+Math.random()*7)+T[1]*s.sp*.25],s.L[1]>.5?PALE:SAND,{s:.2,l:.6+Math.random()*.9,k:.75})}
 // the second worm shows itself by the sand it lifts
 const f=s.foe;if(f)for(let i=0;i<5;i++){const u=Math.random()*70,c=foe.mid(u),h=dune(c[0],c[2]);if(Math.abs(h-c[1])<R*1.5)bit([c[0]+(Math.random()-.5)*9,h+.3,c[2]+(Math.random()-.5)*9],[(Math.random()-.5)*8,4+Math.random()*8,(Math.random()-.5)*8],SAND,{s:.26,l:.7+Math.random()*.8,k:.8})}}
function camera(dt){let e,l,roll=0;if(s.mode==='call'){const h=mid(4),d=Math.hypot(h[0],h[2]);e=[0,dune(0,0)+2.3,0];l=V.add(h,[0,1,0]);if(s.t<1.7&&!o.again)l=V.mix([s.x*.6,9,-60],l,ease(s.t/1.7));s.shake=Math.max(s.shake,lim(1-d/130,0,1)*.6)}
 else{const q=s.mode==='lost'?{p:s.rider,T:s.lT,X:s.lX}:seat();if(s.mode==='ride'){s.lT=q.T;s.lX=q.X}if(s.mode==='lost'){e=[cam.x,Math.max(cam.y,dune(cam.x,cam.z)+2),cam.z];l=s.rider}else{
  /* the eye rides along with the body, so only turns and bumps are smoothed */if(s.sp0&&s.mt>1.2)for(const i of[0,2]){eye[i]+=q.p[i]-s.sp0[i];look[i]+=q.p[i]-s.sp0[i]}s.sp0=q.p;
  s.bk=near(s.bk||0,PLAY.held('ArrowDown','s')||s.back>0?1:0,9,dt);s.back=(s.back||0)-dt;const B=s.bk>.5?-1:1,fly=ease(s.lift/5),rn=s.run_?1:0,T=V.norm([q.T[0],q.T[1]*(1-.55*fly),q.T[2]]);const p=V.add(V.add(q.p,T,-(7+3.5*fly-1.5*rn)*B),[0,1,0],3.7+1.6*fly-2.3*s.hid);if(s.hid<.03&&!s.und)p[1]=Math.max(p[1],dune(p[0],p[2])+1.6);e=p;l=V.add(V.add(q.p,T,(34-20*fly)*B),[0,1,0],.5-2.5*fly);roll=-s.steer*.09-s.bal*.05;const k=ease(s.mt/1.15);if(k<1){e=V.mix(V.add(V.mix([0,dune(0,0)+2.3,0],p,k),[0,1,0],Math.sin(k*Math.PI)*7),p,k);l=V.mix(V.add(mid(8),[0,2,0]),l,k)}}}
 const k=s.mode==='call'||s.mt<1.2?1:s.mode==='lost'?1-Math.exp(-dt*5):1-Math.exp(-dt*9);for(let i=0;i<3;i++){eye[i]+=(e[i]-eye[i])*(s.mode==='ride'&&s.mt>1.2?1-Math.exp(-dt*14):k);look[i]+=(l[i]-look[i])*k}s.shake*=Math.exp(-dt*3);const j=(s.shake*.5+(s.I||0)*.10+s.hid*.05+(s.mode==='ride'?.035:0));aim([eye[0]+Math.sin(s.t*37)*j,eye[1]+Math.sin(s.t*43+1)*j,eye[2]+Math.sin(s.t*31+2)*j],look);cam.roll=near(cam.roll,roll,5,dt)}
const lens=()=>{cam.f=H*(.92-.1*lim((s.sp-25)/14,0,1)-.06*s.L[1]*(s.mode==='ride'?1:0))};
const me={step,lens,tag:s,frames,seat,mid,round_,R,again:!!o.again,foe,dash,
 key(k,on){if(!on)return;if(k===' '||k==='ArrowUp'||k==='w')press();else if(k==='ArrowLeft'||k==='ArrowRight'||k==='a'||k==='d'){s.keys=1;s.ref=null;s.aim=0}},down(){s.mouse=1;press()},up(){s.mouse=0},
 // once you steer with the keys, a mouse that only rests there does nothing. it has to be moved on purpose
 move(x){if(s.keys){s.ref??=x;if(Math.abs(x-s.ref)<W*.06)return;s.keys=0}s.aim=lim((x/W-.5)*2.6,-1,1);if(Math.abs(s.aim)<.08)s.aim=0},
 // one hand steers by where it is. with two, tilt them like reins. pinch, or make a fist, to hold on. a hand the camera loses for a moment still counts
 hands(L){const A=L.filter(h=>!h.miss).sort((a,b)=>a.x-b.x);if(!A.length)return;s.aim=lim(A.length>1?(A[1].y-A[0].y)/H*3.6:(A[0].x/W-.5)*3,-1,1);if(Math.abs(s.aim)<.1)s.aim=0;const g=A.some(h=>h.on||h.f===0);if(g&&!s.grip)press();s.grip=g?1:0;s.gripAt=performance.now()},
 done:()=>s.lt>9,order:q=>/^(?:hook(?: it)?|now|pull(?: up)?|up|come up|surface|jump)$/.test(q)?()=>{press();s.vox=true;return''}:/^(?:dive|down|under|go under|let go)$/.test(q)?()=>{s.vox=false;return''}:/^(?:look )?(?:back|behind)(?: me)?$/.test(q)?()=>{s.back=2.5;return''}:null};return me};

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
