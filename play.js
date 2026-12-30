/* Play: real 3D games, and one made of dots (flat: it paints itself). This file has the camera, the sound and the menu.
   The rules of the games are in games.js and holdem.js, and their pictures are made in real/. A game is an object: step(dt), draw(), and any of key, down, up, hands, end.
   The world is in metres: x right, y up, and you look along -z when you start. */
const PLAY=(()=>{
const TAU=Math.PI*2,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>(k=lim(k,0,1),k*k*(3-2*k)),near=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(a[0],a[1],a[2]),
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]};
const seeded=k=>()=>(k=k*16807%2147483647)/2147483647,FIB=n=>Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)]});

/* ---------- drawing ---------- */
const cam={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,f:800,fog:0,bg:[0,0,0]};
// the dunes. the same sums are done here and in real/worm.js, so your feet and the picture agree
const du=t=>{const s=.5+.5*Math.sin(t+.55*Math.sin(t));return s*s},in_=(t,a,b)=>ease((t-a+60)/120)*(1-ease((t-b+60)/120)),
 // the desert has places, in circles around where you start: dunes, canyon, salt, a buried city, night. then dunes again. how much of each is here
 land=(x,z)=>{const t=Math.hypot(x,z)%2500;return[in_(t,500,1000),in_(t,1000,1500),in_(t,1500,2000),in_(t,2000,2440)]},
 dune=(x,z)=>{const t=Math.hypot(x,z)%2500,w=Math.sin(z*.011)*1.7+Math.sin(x*.007+z*.004)*1.3;return(11*du(x*.021+z*.012+w)+5*du(z*.034-x*.013+Math.sin(x*.017)*1.4)+.7*Math.sin(x*.09+z*.05+Math.sin(z*.06)))*(1-.45*in_(t,500,1000)-.96*in_(t,1000,1500)-.4*in_(t,1500,2000))};
const aim=(e,to)=>{const d=V.norm(V.sub(to,e));cam.x=e[0];cam.y=e[1];cam.z=e[2];cam.yaw=Math.atan2(d[0],-d[2]);cam.pitch=Math.asin(lim(d[1],-1,1))};
// a place on the screen, as a direction in the world
function ray(x,y){const a=[(x-W/2)/cam.f,-(y-H/2)/cam.f,-1];let c=Math.cos(cam.pitch),s=Math.sin(cam.pitch);const Y=a[1]*c-a[2]*s,z=a[1]*s+a[2]*c;c=Math.cos(cam.yaw);s=Math.sin(cam.yaw);return V.norm([a[0]*c-z*s,Y,z*c+a[0]*s])}
// and back: a place in the world, on the screen
function see(p){let x=p[0]-cam.x,y=p[1]-cam.y,z=p[2]-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw);[x,z]=[x*c+z*s,z*c-x*s];c=Math.cos(cam.pitch);s=Math.sin(cam.pitch);[y,z]=[y*c+z*s,z*c-y*s];c=Math.cos(cam.roll);s=Math.sin(cam.roll);[x,y]=[x*c-y*s,x*s+y*c];return z>-.05?null:[W/2-x/z*cam.f,H/2+y/z*cam.f,-z]}
const SEED=(r=>Float32Array.from({length:4096},r))(seeded(77));
// knees and elbows find their own place
const bend=(a,b,l,out)=>{const m=V.mix(a,b,.5),d=V.len(V.sub(a,b))/2,h=Math.sqrt(Math.max(0,l*l-d*d));return V.add(m,V.norm(out),h)};
// bits that fly off, fall and fade
let bits_=[];const bit=(p,v,c,o={})=>{if(bits_.length<3200)bits_.push({p:[...p],v:[...v],c,t:0,l:o.l||1,s:o.s||.12,g:o.g??-9,k:o.k||1,d:o.d??.6})};
function bitsStep(dt){let j=0;for(const b of bits_){b.t+=dt;if(b.t>b.l)continue;b.v[1]+=b.g*dt;const e=Math.exp(-b.d*dt);for(let i=0;i<3;i++){b.v[i]*=e;b.p[i]+=b.v[i]*dt}bits_[j++]=b}bits_.length=j}
const burst=(p,m,v,c,o)=>{for(let i=0;i<m;i++){const y=1-2*Math.random(),r=Math.sqrt(1-y*y),a=Math.random()*TAU,s=v*(.3+.7*Math.random());bit(p,[r*Math.cos(a)*s,y*s,r*Math.sin(a)*s],c,{...o,l:(o?.l||1)*(.5+.5*Math.random())})}};

/* ---------- sound: made here, no files ---------- */
let ac=null,out=null,hiss=null;const quiet=()=>!!(st?.play?.mute||localStorage.quiet);
function sound(){if(!ac){const A_=window.AudioContext||window.webkitAudioContext;if(!A_)return null;ac=new A_({latencyHint:'interactive'});out=ac.createGain();const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.002;c.release.value=.12;out.connect(c);c.connect(ac.destination);hiss=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state!=='running')ac.resume().catch(()=>{});out.gain.value=quiet()?0:.8;return ac}
const env=(t,v,l,a=.002)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+l);g.connect(out);return g};
const tone=(t,f0,f1,l,v,type='sine',a)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(10,f1),t+l);o.connect(env(t,v,l,a));o.start(t);o.stop(t+l+.1)};
const rush=(t,l,v,type,f,q=.7,a)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(env(t,v,l,a));s.start(t,Math.random());s.stop(t+l+.15)};
// a sound that goes on until the game ends. to(volume, pitch) changes it smoothly
let going=[];function hum_(type,f,q=.8){if(!ac)return{to(){}};const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start();going.push(s);return{to(v,f2){g.gain.setTargetAtTime(v,ac.currentTime,.12);if(f2)b.frequency.setTargetAtTime(f2,ac.currentTime,.12)}}}
// a sound from a file. it can go round and round, and to() changes how loud it is
let turn=0;const tapes={},tape=n=>tapes[n]??=fetch(`real/${n}.m4a`).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).catch(e=>{console.error(e);delete tapes[n]});
function clip(n,v=1,loop){if(!ac)return{to(){}};const G=ac.createGain(),now_=turn;G.gain.value=v;G.connect(out);tape(n).then(b=>{if(!b||now_!==turn)return;/* you left while it was being read */const s=ac.createBufferSource();s.buffer=b;s.connect(G);if(loop){s.loop=true;s.loopStart=.2;s.loopEnd=.2+loop}s.start(0,loop?.2+Math.random()*(loop-1):0);going.push(s)});return{to(v){G.gain.setTargetAtTime(v,ac.currentTime,.15)}}}
const hush=()=>{turn++;for(const s of going)try{s.stop()}catch{}going=[]};
const sfx=(f)=>{if(ac&&!quiet())f(ac.currentTime)};

/* ---------- the menu, and starting and leaving a game ---------- */
const GAMES={worm:{name:'Worm rider',line:'Hook a sandworm, dive it, feed it, and stay ahead of the storm',keys:'Space or click hooks it. Hold to stay up, let go to dive. Arrows or the mouse steer'},buzzer:{name:'Buzzer beater',line:'Down one, five seconds left, and the ball is yours',keys:'Hold Space and let go on the mark, or hold the mouse and flick it up. A and D step aside'},poker:{name:"Texas Hold'em",line:'No limit, against four regulars who all lie differently',keys:''},life:{name:'Game of Life',line:'Draw some dots, press Start, and see what they become',keys:'Drag to draw. Space starts and stops it'}},ORDER=Object.keys(GAMES);
let g=null,id='',pick='worm',msg=null,end_=null,paused=false,T_=0;
const mine=()=>st.play??={},best=k=>mine().best?.[k]||0,record=(k,v)=>{const b=mine().best??={},was=b[k]||0;if(v>was){b[k]=v;saveState()}return v>was&&was>0};
const set=(q,x)=>{const e=document.getElementById(q);if(e&&e.textContent!==x)e.textContent=x};
const calm=()=>{if(msg&&msg.t<1e8){msg=null;$('#pn')?.classList.remove('on')}},note=(a,b='',s=2.2)=>{msg={a,b,t:s};set('pa',a);set('pb',b);$('#pn')?.classList.add('on')};
// it is over: what you got, and one button to go again
function over(title,line){if(end_)return;letGo();end_={title,line};msg=null;panel(true)}
function play(k,o={}){if(!GAMES[k])return'';if(place!=='play'){if(g)stop();go('play')}else if(g)stop();pick=k;id=k;end_=msg=null;paused=false;down_={};mouse_={};T_=0;bits_=[];sound();
 if(k==='poker')HOLDEM.open();else g=MADE[k](o);if(hOn)H2=[];document.activeElement?.blur?.();panel();wake();return GAMES[k].name}
function stop(){window.REAL?.show('');if(id==='poker')HOLDEM.close();g?.end?.();g=null;id='';hush();bits_=[];end_=msg=null;paused=false;cam.roll=0}
function leave(){if(!id)return;stop()}
const back=()=>{stop();panel()},again=o=>{const k=id;if(!k||k==='poker')return;g?.end?.();hush();bits_=[];end_=msg=null;g=MADE[k]({again:true,...o});panel(true);wake()};
const FIG={};// each game as a small world of dots. made once
const figure=k=>FIG[k]??=(()=>{const o=[],R=seeded(5),F=FIB(700);
 if(k==='worm'){for(let i=0;i<70;i++){const f=i/69,a=Math.PI*(1.06-f*.98),x=Math.cos(a)*.78,y=-Math.sin(a)*.92+.42,r=.2*Math.min(1,.55+f*1.4)*(f>.94?.92:1),seg=(f*17)%1,t=[-Math.sin(a),-Math.cos(a)];for(let j=0;j<22;j++){const g=j/22*TAU+i*.4;o.push([x+(-t[1])*Math.cos(g)*r*(1+.1*seg),y+t[0]*Math.cos(g)*r*(1+.1*seg),Math.sin(g)*r,seg<.16?.25:.55+.45*seg,1])}}for(let i=0;i<420;i++){const a=i*2.39996,r=Math.sqrt(i/420)*1.15;o.push([Math.cos(a)*r,.5+.05*Math.sin(r*9+a*2),Math.sin(a)*r,.4,.8])}for(let i=0;i<60;i++){const a=i/60*TAU;o.push([.77+Math.cos(a)*.03,.34+Math.sin(a)*.12,Math.sin(a*2)*.11,2,1])}}
 if(k==='buzzer'){for(let i=0;i<150;i++){const a=i/150*TAU;o.push([Math.cos(a)*.5,-.12,Math.sin(a)*.5,2,1.2])}for(let j=0;j<24;j++)for(let i=0;i<9;i++){const f=i/8,a=(j+(i%2)*.5)/24*TAU,r=.5-.24*f+.05*f*f;o.push([Math.cos(a)*r,-.12+f*.72,Math.sin(a)*r,.55,.8])}for(const q of F.slice(0,700)){const seam=Math.min(Math.abs(q[0]),Math.abs(q[1]),Math.abs(Math.hypot(q[0]-.9,q[1])-.75))<.05;o.push([q[0]*.29,-.66+q[1]*.29,q[2]*.29,seam?.2:.95,1])}}
 if(k==='poker'){for(let i=0;i<1500;i++){const x=(R()*2-1),y=(R()*2-1);const X=Math.abs(x),t=-y,in_=t<.98&&t>-.35&&(t>.05?X<.9*(1-(t-.05)/.95)**.8*.98:Math.hypot(X-.42,t+.02)<.42)||t<=-.1&&t>-.95&&X<.05+.3*Math.max(0,(-t-.55)/.4)**2;if(in_)for(const z of[-.07,.07])o.push([x*.8,y*.8,z,z>0?.95:.5,1])}}
 if(k==='life'){const on=new Set(['1,0','2,1','0,2','1,2','2,2'].flatMap(q=>{const[x,y]=q.split(',').map(Number);return[[0,0],[5,5],[10,10]].map(([a,b])=>`${x+a},${y+b}`)}));for(let y=0;y<13;y++)for(let x=0;x<13;x++){const a=on.has(`${x},${y}`);if(!a)o.push([(x-6)*.15,(y-6)*.15,0,.2,.8]);else for(let i=0;i<48;i++){const r=.06*Math.sqrt(i/48),b=i*2.39996;o.push([(x-6)*.15+r*Math.cos(b),(y-6)*.15+r*Math.sin(b),0,1,1])}}}return o})();
function menu_(){const G_=GAMES[pick],R=Math.min(H*.2,W*.2,210),cx=W/2,cy=Math.max(R*1.25+40,H*.37),b=best(pick),p=pick==='poker'?HOLDEM.best():b?{worm:`Best ride ${b.toLocaleString()} m`,buzzer:`Best run ${many(b,'shot')} in a row`}[pick]||'':'';after=()=>{marks=[]};
 return{sig:'menu'+pick,all:true,pts:figure(pick).map(q=>[q[0]*R,q[1]*R,Math.max(1.4,R*.0135)*q[4],q[3],undefined,0,2,q[2]*R,cx,cy,pick!=='buzzer'?100:.4,R*1.1]),
  html:`<section class="thing playm" style="top:${Math.round(cy+R*1.25)}px"><h1>${esc(G_.name)}</h1><p>${esc(G_.line)}${G_.keys?`<br>${esc(G_.keys)}`:''}${p?`<br>${esc(p)}`:''}</p>${acts(btn('p_go',pick,pick==='poker'?'Sit down':'Play','btn'))}<div class="modes">${ORDER.map(k=>`<button data-a="p_pick" data-id="${k}"${k===pick?' class="on"':''}>${esc(GAMES[k].name)}</button>`).join('')}</div></section>`}}
function view(){read();if(id==='poker')return HOLDEM.view();if(!g)return menu_();after=()=>{marks=[]};const E=end_,m=msg;
 return{sig:'in'+id,all:true,bare:true,pts:[],html:`<div class="arena ${id}${E||paused?' stop':''}${g.flat||window.REAL?.ok(id)?' ready':''}">${g.flat?'<canvas id="cells"></canvas>':''}</div><div class="hud"><b id="p1"></b><span id="p2"></span></div><div class="tools far play"><div>${[...(g.tools?.()||[]),...(g.flat?[]:[['p_hands',hOn?'Hands off':'Use my hands'],['p_mute',mine().mute?'Sound on':'Sound off']]),['p_back','All games']].map(([a,x,q=''])=>btn(a,q,x)).join('')}</div></div>
  <div id="pn" class="pnote${m||E?' on':''}${E?' end':''}">${E?`<h1>${esc(E.title)}</h1><p>${esc(E.line)}</p>${acts(btn('p_again','','Again','btn'),btn('p_back','','All games'))}`:`<b id="pa">${esc(m?.a||'')}</b><span id="pb">${esc(m?.b||'')}</span>`}</div>`,lab:g.lab?.()||''}}
let dt_=0;function tick(dt){if(!g||paused||!g.flat&&!real(id))return;dt_+=dt;T_+=dt;if(msg&&(msg.t-=dt)<0){msg=null;$('#pn')?.classList.remove('on')}g.step(dt);bitsStep(dt*(g.slow??1))}
// the picture itself is made in real/, on a canvas of its own. true means it covered the dots
function paint(){if(!g){if(id!=='poker')window.REAL?.show('');return false}if(g.flat){window.REAL?.show('');g.paint();return true}if(!real(id)){last_=null;return false}if(last_!==g){last_=g;at_=0;$('.arena')?.classList.add('ready')}const m=performance.now();if(at_&&m-at_<60)REAL.pace(m-at_);at_=m;const d=Math.min(.1,dt_);dt_=0;cam.f=H*.9;g.lens?.();REAL.paint(id,g,d);return true}
// the 3D code is only read when you open Play, and each game is only built when you start it
let read_=null;const FILES=['three','engine','kit','people','worm','buzzer'];
const read=()=>read_??=(async()=>{for(const f of FILES)await new Promise((y,n)=>{const e=document.createElement('script');e.src=`real/${f}.js`;e.onload=y;e.onerror=()=>n(Error(f));document.head.append(e)});wake()})().catch(e=>{console.error(e);read_=null});
// two empty frames first, so the word Loading is on the screen before the building starts
let last_=null,at_=0,held_=0;const real=k=>{if(!window.REAL?.MAKE[k]){read();return false}if(!REAL.ok(k)&&!REAL.made[k]&&++held_%3){wake();return false}return REAL.ready(k)};
let away=0;const halt=(on,left)=>{if(!g||paused===on||end_)return;letGo();paused=on;away=on&&left?1:0;$('.arena')?.classList.toggle('stop',on);if(on){note('Paused',left?'It goes on when you come back':'Click to go on',1e9);ac?.suspend?.()}else{msg=null;$('#pn')?.classList.remove('on');ac?.resume?.()}active=Date.now();wake()};
// another window took over: stop, and go on by itself a moment after you are back, because the click that brings a window forward never reaches the page
addEventListener('blur',()=>{if(g&&!g.idle)halt(true,true);else letGo()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&!g.idle)halt(true,true)});
addEventListener('focus',()=>{if(!paused||!away)return;const me=g;set('pa','Ready');set('pb','');setTimeout(()=>{if(g===me&&paused&&away&&document.hasFocus())halt(false)},700)});

/* ---------- keys, mouse, hands, words ---------- */
let down_={},mouse_={};
// every key and button counts as up again: when a game stops, ends, or loses the window. otherwise the next one starts with a key held down
function letGo(){const K_=Object.keys(down_).filter(k=>down_[k]),M_=mouse_;down_={};mouse_={};if(!g||end_)return;for(const k of K_)g.key?.(k,false);for(const b in M_)g.up?.(mx,my,M_[b],true)}
function key(e,on){if(place!=='play')return false;const k=e.key.length===1?e.key.toLowerCase():e.key;if(!on&&!down_[k])return false;if(!on)delete down_[k];
 if(id==='poker')return on?HOLDEM.key(e,k):false;
 if(!g){if(!on||typing())return false;if(k==='ArrowLeft'||k==='ArrowRight'){pick=ORDER[(ORDER.indexOf(pick)+(k==='ArrowRight'?1:ORDER.length-1))%ORDER.length];panel();return true}if((k==='Enter'||k===' ')&&document.activeElement.tagName!=='BUTTON'){play(pick);return true}return false}
 if(on&&k==='Escape'){back();return true}if(k==='Tab')return false;if(paused){if(on)halt(false);return true}if(end_){if(on&&(k===' '||k==='Enter')&&!e.repeat&&document.activeElement.tagName!=='BUTTON')again();return k!=='Enter'&&k!==' '||document.activeElement.tagName!=='BUTTON'}
 if(on&&e.repeat)return true;down_[k]=on;g.key?.(k,on);return true}
const held=(...k)=>k.some(q=>down_[q]);
// mouse events, not pointer events: with one button held, a pointer never reports the second
document.getElementById('desk').addEventListener('mousedown',e=>{if(!e.target.matches('.arena')||!g)return;e.preventDefault();document.activeElement?.blur?.();if(paused)return halt(false);if(end_)return;sound();const h=e.button===2||e.ctrlKey?1:0;mouse_[e.button]=h;g.down?.(e.clientX,e.clientY,h)});
addEventListener('mouseup',e=>{const h=mouse_[e.button];if(h===undefined)return;delete mouse_[e.button];if(place==='play'&&g&&!paused&&!end_)g.up?.(e.clientX,e.clientY,h)});addEventListener('pointermove',e=>{if(place==='play'&&g&&!paused)g.move?.(e.clientX,e.clientY)});
addEventListener('contextmenu',e=>{if(e.target.closest?.('.arena'))e.preventDefault()});
addEventListener('keyup',e=>{if(place==='play'&&g)key(e,false)});
// true means the game used the hands, so they do not press buttons as well
const hands=L=>{if(!g||paused||end_||!g.hands)return false;g.hands(L);wake();return true};
function act_(a,x){if(id==='poker'&&HOLDEM.act(a,x))return true;if(!a.startsWith('p_'))return false;if(a==='p_pick'){pick=x;panel()}else if(a==='p_go')play(x);else if(a==='p_again')again();else if(a==='p_back')back();else if(a==='p_mute'){mine().mute=!mine().mute;saveState();if(ac)out.gain.value=quiet()?0:.8;panel(true)}else if(a==='p_hands'){say(useHands(!hOn),false);panel(true)}else if(!HOLDEM.act(a,x))g?.act?.(a,x);return true}
const NAMED=[[/(?:sand ?)?worm(?: rider)?|shai.?hulud|dune/,'worm'],[/buzzer(?: ?beater)?|(?:the )?last shot|(?:some )?hoops/,'buzzer'],[/(?:texas )?hold.?em|poker|cards/,'poker'],[/(?:conway.?s )?game of life|life game/,'life']];
const which=x=>NAMED.find(([r])=>new RegExp(`^(?:a |an |the |some )?(?:giant |big |huge )?(?:${r.source})(?: game| table)?$`).test(x))?.[1];
function order(q){let m;
 if(m=/^(?:turn (?:yourself )?into|become|shape ?shift (?:in)?to|change (?:yourself )?into|transform into|morph into|be) (.+)$/.exec(q)){const k=which(m[1]);if(k==='worm')return()=>{play('worm');return''}}
 if(m=/^(?:play|start|open|launch|let me play|let's play|go to|show me|give me|i want to play|i want to|ride|shoot|do|sit down (?:at|for)|deal me into)(?: me)? (.+)$/.exec(q)){const k=which(m[1]);if(k)return()=>play(k)}
 if(/^(?:deal me in|deal)$/.test(q)&&place!=='build')return()=>play('poker');if(place!=='play'&&!/^(?:worm rider|buzzer beater|poker|(?:texas )?hold.?em|(?:the |conway.?s )?game of life)$/.test(q))return null;const k=which(q);if(k)return()=>play(k);
 if(id&&/^(?:leave|stop playing|quit|exit|all games|leave the (?:game|table)|get me out|stop the game|(?:other|another) game)$/.test(q))return()=>{back();return''};
 if(id&&id!=='poker'&&/^(?:again|restart|one more(?: time)?|play again|try again|start over|run it back)$/.test(q))return()=>{again();return''};
 if(id&&/^pause$/.test(q))return()=>{halt(true);return''};if(paused&&/^(?:go on|resume|continue|unpause|keep going)$/.test(q))return()=>{halt(false);return''};
 if(/^(?:sound|music) (on|off)$|^mute(?: the)?(?: sound| game)?$/.test(q))return()=>{const on=/on$/.test(q);if(!!mine().mute===on)act_('p_mute');return on?'Sound on':'Sound off'};
 return id==='poker'?HOLDEM.order(q):g?.order?.(q)||null}
const MADE={};
return{MADE,V,TAU,lim,mix,ease,near,seeded,FIB,SEED,cam,dune,land,aim,ray,see,bend,bit,burst,eachBit:f=>{for(const b of bits_)f(b,b.k*(1-b.t/b.l))},sound,tone,rush,hum:hum_,clip,tape,sfx,env,ac:()=>ac,now:()=>ac?.currentTime||0,note,calm,over,set,record,best,mine,held,panel:()=>panel(true),
 play,leave,view,tick,paint,key,hands,act:act_,order,halt,again,back,ended:()=>!!end_,id:()=>id,game:()=>g,paused:()=>paused,moving:()=>!!g&&!paused&&!g.still?.()&&!(end_&&g.done?.()),dark:()=>!!g,real:k=>real(k),
 BODY:()=>figure(pick).filter((_,i,a)=>a.length<900||i%Math.ceil(a.length/850)===0),home:()=>GAMES[pick].name}
})();
