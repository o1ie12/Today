/* Two more sides of the board.
   Recall: it names a topic, you write what you remember on paper, then it shows the full list to compare with. Topics live in today/recall.json.
   Play: a half court. Drag a player to draw a cut, drag the ball to a teammate to pass, then watch the dots run it. */
const BENCH=(()=>{
const css=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim(),b=(x,q=x,on)=>`<button data-a="do" data-id="${esc(q)}"${on?' class="on"':''}>${esc(x)}</button>`;
const canvas=()=>{const c=$('#ink'),D=Math.min(2,devicePixelRatio||1),w=Math.round(W*D),h=Math.round(H*D);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);return g};
const title=(h,x)=>`<header class="top"><div><${h}</div>${x||''}</header>`;

/* ---------- recall ---------- */
let R={phase:'pick',id:null,at:0,got:new Set()},subj=null,tick1=0;
const mem=()=>st.recall??={},pool=()=>topics.filter(q=>!subj||q.subject===subj),cur_=()=>topics.find(q=>q.id===R.id);
// what you know least, or have left the longest, comes first
const due=q=>{const m=mem()[q.id];if(!m)return 1.5;const f=m.got.length/Math.max(1,m.n);return diff(m.at,today())/(f>=.99?8:f>=.7?4:1.5)};
const pickNext=not=>{const L=pool(),best=[...L].sort((a,b)=>due(b)-due(a)).filter(q=>L.length<2||q.id!==not);R={phase:'pick',id:best[0]?.id||null,at:0,got:new Set()}};
const secs=()=>Math.floor((Date.now()-R.at)/1e3),mmss=n=>`${n/60|0}:${String(n%60).padStart(2,'0')}`;
const begin=()=>{if(!cur_())return'There are no topics yet';R.phase='go';R.at=Date.now();clearInterval(tick1);tick1=setInterval(()=>{if(R.phase!=='go'||place!=='build'||st.pad!=='recall')return clearInterval(tick1);const e=$('#left');if(e)e.textContent=leftText();wake()},1000);panel();return''};
const leftText=()=>{const q=cur_(),n=(q?.mins||5)*60-secs();return n>0?`${mmss(n)} left`:'Time is up. Finish the line you are on'};
const reveal=()=>{R.phase='check';R.got=new Set();clearInterval(tick1);panel();return''};
const save=()=>{const q=cur_();mem()[q.id]={at:today(),got:[...R.got],n:q.list.length};saveState();const n=R.got.size;pickNext(q.id);panel();return`${n} of ${q.list.length} on ${q.title}`};
function recall(){const q=cur_(),subs=[...new Set(topics.map(q=>q.subject))],after_=()=>{marks=[]};after=after_;
 const head=title(`h1>Recall</h1>${WS.modes()}`),side=topics.length?`<div class="tools"><div>${b('Everything','recall everything',!subj)}${subs.map(s=>b(s,'recall '+s,subj===s)).join('')}</div></div>`:'';
 const list=`<div class="tools far topics"><div class="builds">${pool().map(z=>{const m=mem()[z.id];return`<button data-a="do" data-id="${esc('topic '+z.id)}"${z.id===R.id?' class="on"':''}>${esc(z.title)}${m?` ${m.got.length}/${m.n}`:''}</button>`}).join('')}</div></div>`;
 if(!q)return{sig:'none',pts:[],all:true,html:`<div class="board"></div>${head}${side}<p class="picked">No topics yet. Ask Claude to add some</p>`};
 const w=Math.min(W-420,860);
 if(R.phase==='check'){const L=words(q.title,W/2,0,w,70,46,3200,true),top=112,m=R.got.size,o=L.pts.map(p=>[p[0],p[1]+top,p[2],p[3]]);
  // one light for each line, lit as you tick it
  const n=q.list.length,z=Math.min(28,w/n),y=top+L.end+26;for(let i=0;i<n;i++)blob(o,W/2+(i-(n-1)/2)*z,y,z*.3,R.got.has(i)?1:.2,40);
  return{sig:['check',q.id,[...R.got].join()].join('|'),pts:o,all:true,html:`<div class="board"></div>${head}<section class="test" style="top:${y+24}px;bottom:96px"><h2 class="sr">${esc(q.title)}</h2><p style="font-size:14px;line-height:20px;margin-bottom:8px">Tick what you had on paper</p><div class="tally pane">${q.list.map((x,i)=>`<div class="row todo"><button class="check${R.got.has(i)?' yes':''}" data-a="do" data-id="tick ${i+1}" aria-pressed="${R.got.has(i)}" aria-label="${esc(x)}"></button><button class="t" data-a="do" data-id="tick ${i+1}">${esc(x)}</button></div>`).join('')}</div>${acts(`<button class="btn" data-a="do" data-id="save the test">Save ${m} of ${n}</button>`)}</section>`}}
 const go_=R.phase==='go',L=words(q.title,W/2,0,w,H*.32,Math.min(104,W*.075),6000,true),top=Math.max(120,H*.36-L.end/2),y=top+L.end+28;
 return{sig:[R.phase,q.id].join('|'),pts:L.pts.map(p=>[p[0],p[1]+top,p[2],p[3]]),all:true,html:`<div class="board"></div>${head}${go_?'':side+list}<section class="test" style="top:${y}px"><h2 class="sr">${esc(q.title)}</h2><p>${esc(go_?q.ask:`${many(q.list.length,'thing')} to remember. Take a blank sheet, about ${many(q.mins||5,'minute')}`)}</p>${go_?`<p id="left" style="margin-top:44px;font-variant-numeric:tabular-nums">${leftText()}</p>${acts(`<button class="btn" data-a="do" data-id="show the answer">Show the answer</button>`,b('Stop','stop the test'))}`:acts(`<button class="btn" data-a="do" data-id="start the test">Start</button>`,b('Another one','next topic'))}</section>`}}
// the time left is a row of dots that go out one by one
function paintR(){const g=canvas(),e=$('#left');if(R.phase!=='go'||!e)return;const n=48,f=1-secs()/((cur_()?.mins||5)*60),y=e.getBoundingClientRect().top-20,ink=css('--ink');g.fillStyle=ink;for(let i=0;i<n;i++){g.globalAlpha=i<n*f?.9:.14;g.fillRect(W/2+(i-(n-1)/2)*11-2.5,y-2.5,5,5)}g.globalAlpha=1}

/* ---------- play ---------- (metres, the basket at the top) */
const CW=15,CH=14,HOOP=[7.5,1.575],START=[[7.5,9.3],[2.6,7],[12.4,7],[1,2.4],[14,2.4]];
let step=0,run=null,held=null,G=null,D=null,sel=-1;
const plays=()=>{st.plays??=[];if(!st.plays.length){st.plays.push(fresh_('Play 1'));st.pi=0}return st.plays},fresh_=n=>({name:n,p:START.map(q=>[...q]),ball:0,d:0,steps:[{m:{}}]}),play_=()=>plays()[st.pi]||(st.pi=0,plays()[0]);
const f2=n=>Math.round(n*100)/100,lim=(v,a,z)=>Math.max(a,Math.min(z,v)),str=P=>P.map(q=>f2(q[0])+','+f2(q[1])).join(' '),read=s=>s.split(' ').map(q=>q.split(',').map(Number));
const geo=()=>{const top=H<700?96:112,z=Math.min((H-top-104)/CH,(W-(W<880?64:440))/CW);return G={z,x:W/2-CW*z/2,y:top}},px=q=>[G.x+q[0]*G.z,G.y+q[1]*G.z],un=(x,y)=>[lim((x-G.x)/G.z,.2,CW-.2),lim((y-G.y)/G.z,.2,CH-.2)];
// where everyone stands before step k, and who has the ball
const spots=k=>{const P=play_(),o=P.p.map(q=>[...q]);for(let i=0;i<k;i++)for(const [n,d] of Object.entries(P.steps[i].m))o[n]=read(d).at(-1);return o},holder=k=>{const P=play_();let h=P.ball;for(let i=0;i<k;i++)if(P.steps[i].b!=null)h=P.steps[i].b;return h};
const trail=(k,n)=>{const d=play_().steps[k]?.m[n];if(!d)return null;const P=read(d);P[0]=spots(k)[n];return P};
const len=P=>P.reduce((a,q,i)=>i?a+Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]):0,0);
const along=(P,f)=>{let l=len(P)*lim(f,0,1);for(let i=1;i<P.length;i++){const s=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(l<=s||i===P.length-1){const k=s?Math.min(1,l/s):1;return[P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k]}l-=s}return P[0]};
const ease=f=>f<.5?2*f*f:1-(2-2*f)**2/2,took=k=>{const S=play_().steps[k];return Math.max(S.b!=null?1.1:.7,...Object.keys(S.m).map(n=>len(trail(k,n))/5))};
// a defender stays between their player and the basket, closer to the ball, and is a moment late
const guard=(q,ball)=>{const x=HOOP[0]-q[0],y=HOOP[1]-q[1],l=Math.hypot(x,y)||1,k=Math.min(ball?1.1:1.9,l*.6);return[q[0]+x/l*k,q[1]+y/l*k]};
const ballAt=(q,to)=>[q[0]+(q[0]>13.8?-.62:.62),q[1]+.36];
// everything at one moment: players, ball, defenders
function now(){if(!run){const o=spots(step),h=holder(step);return{o,b:ballAt(o[h]),h}}
 const {k,f}=run,o=spots(k),S=play_().steps[k];for(const n of Object.keys(S.m))o[n]=along(trail(k,n),ease(f));const h=holder(k);if(S.b==null)return{o,b:ballAt(o[h]),h};
 const g=ease(lim((f-.3)/.4,0,1)),a=ballAt(o[h]),z=ballAt(o[S.b]);return{o,b:[a[0]+(z[0]-a[0])*g,a[1]+(z[1]-a[1])*g],h:g>.5?S.b:h}}
const edit=()=>{run=null;D=null},put_=()=>{saveState();panel(true);wake()};
const start=()=>{const P=play_();if(!P.steps.some(S=>Object.keys(S.m).length||S.b!=null))return'Drag a player first, so there is something to run';run={k:0,f:0,rest:.35};D=null;panel(true);wake();return''};
function tick(dt){if(!run||run.end)return;if(run.rest>0){run.rest-=dt}else{run.f+=dt/took(run.k);if(run.f>=1){if(run.k<play_().steps.length-1){run.k++;run.f=0;run.rest=.18}else{run.f=1;run.rest=9;run.end=1;setTimeout(()=>{if(run?.end){step=play_().steps.length-1;run=null;D=null;step=play_().steps.length;panel(true);wake()}},700)}}}
 const S=now(),k=1-Math.exp(-dt*3.4);D??=S.o.map((q,i)=>guard(q,i===S.h));D=D.map((d,i)=>{const g=guard(S.o[i],i===S.h);return[d[0]+(g[0]-d[0])*k,d[1]+(g[1]-d[1])*k]})}
const last=()=>step>=play_().steps.length;
function down(x,y){if(st.pad!=='play')return;geo();if(run){edit();panel(true)}if(last()&&play_().steps.length)step=play_().steps.length-1;const S=now(),q=[x,y],near=(p,r)=>{const a=px(p);return Math.hypot(a[0]-q[0],a[1]-q[1])<r};
 if(near(S.b,13)){held={k:'ball',at:un(x,y)};return wake()}const i=S.o.map((p,i)=>[Math.hypot(px(p)[0]-x,px(p)[1]-y),i]).sort((a,b)=>a[0]-b[0])[0];if(i[0]>30)return;
 held={k:play_().set?'set':'cut',i:i[1],P:[S.o[i[1]]]};sel=i[1];wake()}
function move(x,y){if(!held)return;const p=un(x,y);if(held.k==='ball')held.at=p;else if(held.k==='set')held.to=p;else{const l=held.P.at(-1);if(Math.hypot(l[0]-p[0],l[1]-p[1])>.12)held.P.push(p)}wake()}
function up(){const h=held;held=null;if(!h)return;const P=play_(),S=P.steps[step];if(h.k==='ball'){const o=spots(step),i=o.map((p,i)=>[Math.hypot(p[0]-h.at[0],p[1]-h.at[1]),i]).filter(q=>q[1]!==holder(step)).sort((a,b)=>a[0]-b[0])[0],ends=o.map((p,i)=>trail(step,i)?.at(-1)||p).map((p,i)=>[Math.hypot(p[0]-h.at[0],p[1]-h.at[1]),i]).filter(q=>q[1]!==holder(step)).sort((a,b)=>a[0]-b[0])[0],to=i[0]<ends[0]?i:ends;if(to[0]<1.3){keep();if(P.set)P.ball=to[1];else S.b=to[1];put_()}return wake()}
 if(h.k==='set'){if(h.to){keep();P.p[h.i]=h.to.map(f2);put_()}return}
 if(len(h.P)<.5){if(S.m[h.i]){keep();delete S.m[h.i];put_();say('Took that cut out')}return wake()}keep();S.m[h.i]=str(WS.rdp(h.P.map(q=>[q[0]*100,q[1]*100]),6).map(q=>[q[0]/100,q[1]/100]));put_()}
const setup=on=>{const P=play_();edit();on?P.set=1:delete P.set;if(on)step=0;put_();return on?'Drag players to where they start':''};
function example(){keep();const P=play_();Object.assign(P,{name:'Give and go',p:[[7.5,9.3],[2.6,7],[12.4,7],[1,2.4],[14,2.4]],ball:0,steps:[{m:{},b:1},{m:{0:'7.5,9.3 6.7,8 6.6,6 7,4 7.3,2.6',2:'12.4,7 11,8.2 8.6,9'}},{m:{},b:0}]});delete P.set;step=0;run=null;put_();return start()}
// the court, in lights
function court(){geo();const o=[],z=G.z,d=5.2,v=.36,line=(a,b_,q=v)=>{const [x,y]=px(a),[u,w]=px(b_),n=Math.max(2,Math.round(Math.hypot(u-x,w-y)/d));for(let i=0;i<=n;i++)o.push([x+(u-x)*i/n,y+(w-y)*i/n,1.9,q])},ring=(c,r,a,e,q=v)=>{const [x,y]=px(c);arc(o,x,y,r*z,a,e,Math.max(6,Math.round(Math.abs(e-a)*r*z/d)),q,1.9)};
 line([0,0],[CW,0]);line([0,0],[0,CH]);line([CW,0],[CW,CH]);line([0,CH],[CW,CH]);line([5.05,0],[5.05,5.8]);line([9.95,0],[9.95,5.8]);line([5.05,5.8],[9.95,5.8]);ring([7.5,5.8],1.8,0,T/2);ring([7.5,CH],1.8,T/2,T);ring(HOOP,1.25,0,T/2);
 const a=Math.acos(6.6/6.75);line([.9,0],[.9,HOOP[1]+6.75*Math.sin(a)]);line([14.1,0],[14.1,HOOP[1]+6.75*Math.sin(a)]);ring(HOOP,6.75,a,T/2-a);line([6.6,1.2],[8.4,1.2],1);ring(HOOP,.23,0,T,2);return o}
function paintP(){geo();const g=canvas(),z=G.z,ink=css('--ink'),bg=css('--bg'),hot=css('--hot'),P=play_(),S=now(),r=lim(z*.36,10,16);
 const dots=(Q,gap,s,al,col=ink)=>{const n=Math.floor(len(Q)*z/gap);g.fillStyle=col;g.globalAlpha=al;for(let i=1;i<=n;i++){const [x,y]=px(along(Q,i/Math.max(1,n)));g.beginPath();g.arc(x,y,s,0,7);g.fill()}g.globalAlpha=1},tip=(Q,al,col=ink)=>{const e=px(Q.at(-1)),a=px(along(Q,1-.35/Math.max(.36,len(Q)))),t_=Math.atan2(e[1]-a[1],e[0]-a[0]);g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=2.2;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(e[0]-9*Math.cos(t_-.55),e[1]-9*Math.sin(t_-.55));g.lineTo(...e);g.lineTo(e[0]-9*Math.cos(t_+.55),e[1]-9*Math.sin(t_+.55));g.stroke();g.globalAlpha=1};
 const k=run?run.k:Math.min(step,P.steps.length-1);if(!P.set&&!(last()&&!run)){for(let n=0;n<5;n++){if(held?.k==='cut'&&held.i===n)continue;const Q=trail(k,n);if(Q){dots(Q,7,1.7,run?.25:.8);tip(Q,run?.25:.9)}}const to=P.steps[k].b;if(to!=null){const o=spots(k),a=o[holder(k)],b_=trail(k,to)?.at(-1)||o[to];dots([a,b_],13,2,run?.25:.85,hot);tip([a,along([a,b_],1-.5/Math.max(.6,len([a,b_])))],run?.25:.85,hot)}}
 if(held?.k==='cut'&&held.P.length>1){dots(held.P,7,1.7,.9);tip(held.P,.9)}if(held?.k==='set'&&held.to)S.o[held.i]=held.to;if(held?.k==='ball'){dots([S.o[S.h],held.at],13,2,.85,hot);S.b=held.at}else if(held?.k==='set')S.b=ballAt(S.o[S.h]);
 g.textAlign='center';g.textBaseline='middle';if(P.d){const L=run&&D?D:S.o.map((q,i)=>guard(q,i===S.h));g.strokeStyle=ink;g.lineWidth=2;g.lineCap='round';for(const q of L){const [x,y]=px(q),e=r*.5;g.globalAlpha=.75;g.beginPath();g.moveTo(x-e,y-e);g.lineTo(x+e,y+e);g.moveTo(x+e,y-e);g.lineTo(x-e,y+e);g.stroke()}g.globalAlpha=1}
 g.font=`600 ${Math.round(r*1.05)}px -apple-system,BlinkMacSystemFont,sans-serif`;S.o.forEach((q,i)=>{const [x,y]=px(q);g.fillStyle=ink;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle=bg;g.fillText(i+1,x,y+.5)});{const [x,y]=px(S.b);g.fillStyle=bg;g.beginPath();g.arc(x,y,r*.5+2,0,7);g.fill();g.fillStyle=hot;g.beginPath();g.arc(x,y,r*.5,0,7);g.fill()}}
function play(){const P=play_(),any=P.steps.some(S=>Object.keys(S.m).length||S.b!=null);step=Math.min(step,P.steps.length);after=()=>{marks=[]};
 return{sig:['play'].join(),pts:court(),all:true,html:`<div class="board"></div><header class="top"><div><input id="playname" class="bname" value="${esc(P.name)}" aria-label="Name of this play" autocomplete="off">${WS.modes()}</div></header><div class="tools"><div>${b('Starting spots','starting spots',P.set)}${P.steps.map((_,i)=>b(`Step ${i+1}`,`step ${i+1}`,!P.set&&i===step&&!run)).join('')}${b('Add a step')}</div><div>${b(run&&!run.end?'Stop':'Run it',run&&!run.end?'stop':'run it')}</div><div>${b(P.d?'Defense on':'Defense off',P.d?'defense off':'defense on',P.d)}${b('Clear this step')}${P.steps.length>1?b('Remove this step'):''}</div></div><div class="tools far"><div class="builds">${plays().map((q,i)=>b(q.name,`play ${i+1}`,i===st.pi)).join('')}</div><div>${b('New play')}${b('Show Claude')}${plays().length>1||any?b('Delete play'):''}</div></div>${run?'':P.set?'<p class="picked">Drag players to where they start. Choose Step 1 when you are done</p>':any?'':`<div class="picked"><p>Drag a player to draw a cut. Drag the ball to a teammate to pass</p><div class="acts">${b('See an example')}</div></div>`}`}}
const goStep=n=>{const P=play_();if(n<1||n>P.steps.length)return`There are ${P.steps.length} steps`;delete P.set;edit();step=n-1;put_();return''};

const RECALL=[[/^(?:start|begin|go)(?: the test)?$/,()=>R.phase==='check'?'':begin()],[/^(?:show|reveal)(?: me)?(?: the)? (?:answers?|list)$|^(?:show me|i'm done|i am done|done|finished)$/,()=>R.phase==='go'?reveal():R.phase==='check'?save():begin()],[/^(?:next|another|new|skip)(?: (?:topic|one))?$/,()=>{pickNext(R.id);panel();return''}],[/^stop(?: the test)?$/,()=>{R.phase='pick';panel();return''}],[/^save(?: the test| it)?$/,()=>R.phase==='check'?save():''],
 [/^tick (\d+)$/,m=>{const i=m[1]-1;if(R.phase==='check'&&i<cur_().list.length){R.got.has(i)?R.got.delete(i):R.got.add(i);panel(true)}return''}],[/^topic (.+)$/,m=>{const q=topics.find(q=>q.id.toLowerCase()===m[1]);if(q){R={phase:'pick',id:q.id,at:0,got:new Set()};panel()}return''}],
 [/^recall (.+)$/,m=>{enter(m[1]);panel();return''}],[/^(?:throw (?:it|that) away|delete it)$/,()=>'']];
const PLAY=[[/^(?:run|play|watch)(?: it| the play| that)?(?: again)?$|^go$/,()=>start()],[/^stop$/,()=>{edit();panel(true);return''}],[/^(?:starting spots|start(?:ing)? positions?|set up)$/,()=>setup(!play_().set)],[/^step (\d+)$/,m=>goStep(+m[1])],[/^(?:add (?:a |another )?step|next step|new step)$/,()=>{keep();const P=play_();delete P.set;edit();P.steps.push({m:{}});step=P.steps.length-1;put_();return`Step ${step+1}`}],
 [/^(?:turn )?defen[sc]e (on|off)$/,m=>{keep();play_().d=m[1]==='on'?1:0;D=null;put_();return''}],[/^clear (?:this |the )?step$|^throw (?:it|that) away$/,()=>{const P=play_();keep();edit();step=Math.min(step,P.steps.length-1);P.steps[step]={m:{}};put_();return'Cleared'}],[/^(?:remove|delete) (?:this |the )?step$/,()=>{const P=play_();if(P.steps.length<2)return'This is the only step';keep();edit();P.steps.splice(Math.min(step,P.steps.length-1),1);step=Math.min(step,P.steps.length-1);put_();return'Deleted the step'}],
 [/^new play$/,()=>{keep();edit();plays().push(fresh_(`Play ${plays().length+1}`));st.pi=plays().length-1;step=0;put_();return''}],[/^play (\d+)$/,m=>{const i=m[1]-1;if(!plays()[i])return'There is no such play';edit();st.pi=i;step=0;put_();return''}],[/^(?:delete|remove) (?:this |the )?play$/,()=>{const n=play_().name;keep();edit();plays().splice(st.pi,1);st.pi=Math.max(0,Math.min(st.pi,st.plays.length-1));plays();step=0;put_();return`Deleted ${n}`}],[/^(?:see|show|load)(?: me)? an? example$/,()=>example()]];
const order=q=>{for(const [r,f] of st.pad==='recall'?RECALL:PLAY){const m=r.exec(q);if(m)return()=>f(m)}return null};
function enter(x){edit();held=null;step=0;if(st.pad!=='recall')return;const k=(x||'').toLowerCase().trim();subj=k&&k!=='everything'?[...new Set(topics.map(q=>q.subject))].find(s=>s.toLowerCase().includes(k)||k.includes(s.toLowerCase()))||null:null;const one=k&&!subj&&k!=='everything'?topics.find(q=>q.title.toLowerCase().includes(k)):null;if(one)R={phase:'pick',id:one.id,at:0,got:new Set()};else pickNext()}
const none=()=>'';
return{enter,order,tick,down,move,up,view(){if(st.pad==='recall'){if(!cur_())pickNext();return recall()}return play()},paint(){st.pad==='recall'?paintR():paintP()},drop(){held=null},leave(){held=null;run=null;D=null;if(R.phase==='go')R.phase='pick';clearInterval(tick1)},busy:()=>!!held,moving:()=>st?.pad==='play'&&!!run&&!run.end,near:()=>-1,slide:none,zoomAt:none,reset:none,
 key(k){const q=(st.pad==='play'?{r:'run it',n:'add a step',d:play_().d?'defense off':'defense on'}:R.phase==='check'&&/^[1-9]$/.test(k)?{[k]:'tick '+k}:{enter:R.phase==='check'?'save':R.phase==='go'?'show the answer':'start'})[k];return q?()=>{const a=order(q)?.();if(a)say(a,false)}:null},rename(v){keep();play_().name=v;saveState();panel(true)},get state(){return{R,step,run,D,held}},now,spots,holder,px,geo}
})();
