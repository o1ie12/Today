/* Texas Hold'em, no limit, against four regulars. Play money only.
   First the rules and the odds, then the players, then the table. */
const HOLDEM = (() => {
const RD = {2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'J',12:'Q',13:'K',14:'A'};
const RN = {2:'Two',3:'Three',4:'Four',5:'Five',6:'Six',7:'Seven',8:'Eight',9:'Nine',10:'Ten',11:'Jack',12:'Queen',13:'King',14:'Ace'};
const RP = {2:'Twos',3:'Threes',4:'Fours',5:'Fives',6:'Sixes',7:'Sevens',8:'Eights',9:'Nines',10:'Tens',11:'Jacks',12:'Queens',13:'Kings',14:'Aces'};
const SU = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'];
const FULL = [];
for (let r = 2; r <= 14; r++) for (let s = 0; s < 4; s++) FULL.push({ r, s, id: r * 4 + s });
// Unbiased random integer in [0, n) from the browser's cryptographic RNG (rejection sampling avoids modulo bias)
const rint = n => {
  const c = globalThis.crypto;
  if (!c || !c.getRandomValues) return Math.floor(Math.random() * n);
  const a = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n;
  do c.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
};
// Fisher to Yates: every one of the 52! orders is equally likely
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- hand evaluation (5 to 7 cards) ---------- */
function enc(cat, k) { let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (k[i] || 0); return v; }
function straightHigh(has) {
  for (let h = 14; h >= 5; h--) {
    let ok = true;
    for (let k = 0; k < 5; k++) { const r = h - k === 1 ? 14 : h - k; if (!has[r]) { ok = false; break; } }
    if (ok) return h;
  }
  return 0;
}
function evaluate(cards) {
  const rc = new Array(15).fill(0), sc = [[], [], [], []];
  for (const c of cards) { rc[c.r]++; sc[c.s].push(c.r); }
  let fl = null;
  for (const s of sc) if (s.length >= 5) fl = s.slice().sort((a, b) => b - a);
  if (fl) { const has = []; fl.forEach(r => has[r] = 1); const sh = straightHigh(has); if (sh) return { score: enc(8, [sh]), cat: 8, k: [sh] }; }
  const q = [], t = [], p = [], s1 = [];
  for (let r = 14; r >= 2; r--) { const n = rc[r]; if (n === 4) q.push(r); else if (n === 3) t.push(r); else if (n === 2) p.push(r); else if (n === 1) s1.push(r); }
  if (q.length) { const rest = [...q.slice(1), ...t, ...p, ...s1]; const k = [q[0], rest.length ? Math.max(...rest) : 0]; return { score: enc(7, k), cat: 7, k }; }
  if (t.length && (t.length > 1 || p.length)) { const k = [t[0], Math.max(t[1] || 0, p[0] || 0)]; return { score: enc(6, k), cat: 6, k }; }
  if (fl) { const k = fl.slice(0, 5); return { score: enc(5, k), cat: 5, k }; }
  const has = rc.map(x => x > 0); const sh = straightHigh(has);
  if (sh) return { score: enc(4, [sh]), cat: 4, k: [sh] };
  if (t.length) { const rest = [...p, ...s1].sort((a, b) => b - a); const k = [t[0], ...rest.slice(0, 2)]; return { score: enc(3, k), cat: 3, k }; }
  if (p.length >= 2) { const rest = [...p.slice(2), ...s1]; const k = [p[0], p[1], rest.length ? Math.max(...rest) : 0]; return { score: enc(2, k), cat: 2, k }; }
  if (p.length === 1) { const k = [p[0], ...s1.slice(0, 3)]; return { score: enc(1, k), cat: 1, k }; }
  const k = s1.slice(0, 5); return { score: enc(0, k), cat: 0, k };
}
function describe(e) {
  const k = e.k;
  switch (e.cat) {
    case 8: return k[0] === 14 ? 'a Royal Flush' : `a Straight Flush, ${RN[k[0]]} high`;
    case 7: return `Four ${RP[k[0]]}`;
    case 6: return `a Full House, ${RP[k[0]]} full of ${RP[k[1]]}`;
    case 5: return `a Flush, ${RN[k[0]]} high`;
    case 4: return `a Straight, ${RN[k[0]]} high`;
    case 3: return `Three ${RP[k[0]]}`;
    case 2: return `Two Pair, ${RP[k[0]]} and ${RP[k[1]]}`;
    case 1: return `a Pair of ${RP[k[0]]}`;
    default: return `${RN[k[0]]} high`;
  }
}
function best5(cards) {
  let best = null, bestSet = null;
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
    const set = [cards[a], cards[b], cards[c], cards[d], cards[e]];
    const sc = evaluate(set).score;
    if (best === null || sc > best) { best = sc; bestSet = set; }
  }
  return bestSet;
}
function equity(hole, board, nOpp, iters) {
  if (nOpp <= 0) return 1;
  const used = new Set([...hole, ...board].map(c => c.id));
  const rest = FULL.filter(c => !used.has(c.id));
  const need = nOpp * 2 + (5 - board.length);
  let win = 0;
  for (let t = 0; t < iters; t++) {
    for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); const x = rest[k]; rest[k] = rest[j]; rest[j] = x; }
    const b = board.concat(rest.slice(nOpp * 2, need));
    const my = evaluate(hole.concat(b)).score;
    let tie = 0, lose = false;
    for (let o = 0; o < nOpp; o++) {
      const s = evaluate([rest[2 * o], rest[2 * o + 1], ...b]).score;
      if (s > my) { lose = true; break; }
      if (s === my) tie++;
    }
    if (!lose) win += 1 / (tie + 1);
  }
  return win / iters;
}

/* ---------- the regulars ---------- */
const PERSONAS = [
  { name: 'Vic Marlowe', tag: 'The Ice', blurb: 'Hasn’t smiled since 1994. Bets big when he has it.', tight: .15, aggro: .55, bluff: .07, face: .85,
    lines: { raise: ['Let’s make it worth the walk.', 'Raise.', 'You want to see a card? Pay for it.'], call: ['I’ll look.', 'Call.'], fold: ['Not this one.', 'Yours.'], check: ['Check.'], win: ['Thank you.', 'Appreciated.'], allin: ['All of it.'] },
    tells: { strong: ['Vic’s stopped blinking. Completely.', 'He slid his chips forward with two fingers. Smooth. Too smooth.'], weak: ['Vic checked his watch. He’s never done that.', 'A tiny jaw clench. He hates this board.'], none: ['Nothing. Like reading a wall.', 'Vic gives you nothing. That’s the point of Vic.'] } },
  { name: 'Sable Duquesne', tag: 'The Velvet Glove', blurb: 'Plays the player, not the cards. Bluffs with a smile.', tight: .05, aggro: .5, bluff: .28, face: .7,
    lines: { raise: ['Oh, I think I’ll raise.', 'Let’s dance, darling.', 'Up.'], call: ['Mm. I’ll stay.', 'Call, sweetheart.'], fold: ['You can have that one.', 'Fine. Keep it.'], check: ['Check.'], win: ['Was that rude? I don’t mind.', 'Lovely.'], allin: ['Everything. Don’t blink.'] },
    tells: { strong: ['She’s gone quiet. Sable is never quiet.', 'She stopped playing with her earring.'], weak: ['She’s staring right at you. Selling it a little hard.', 'Her laugh came a beat too early.'], none: ['She smiles at you. It means nothing. Or everything.'] } },
  { name: 'Doc Halloran', tag: 'The Arithmetic', blurb: 'Retired actuary. Counts the pot before he breathes.', tight: .3, aggro: .25, bluff: .04, face: .55,
    lines: { raise: ['The numbers say raise.', 'Raise. Purely mathematical.'], call: ['Pot odds. I call.', 'Correct to call.'], fold: ['Negative expectation. Fold.', 'Pass.'], check: ['Check.'], win: ['As calculated.', 'Variance is a myth for the patient.'], allin: ['The math is unambiguous. All in.'] },
    tells: { strong: ['Doc’s pencil is moving fast on his napkin.', 'He pushed his glasses up. He does that with a hand.'], weak: ['Doc sighed at the river. Audibly.', 'He’s re-counting the pot. Looking for a reason.'], none: ['Doc is doing long division in his head.'] } },
  { name: 'Rocco Bianchi', tag: 'The Loud Money', blurb: 'Owns three car washes. Raises to feel alive.', tight: -.12, aggro: .8, bluff: .22, face: .25,
    lines: { raise: ['RAISE. Come on!', 'Let’s gamble, baby!', 'I’m putting you to the test.'], call: ['Yeah, yeah, I call.', 'I gotta see it.'], fold: ['Ehh. Take it.', 'Lucky. You’re lucky.'], check: ['Check, check.'], win: ['THAT’S what I’m talking about!', 'Ship it!'], allin: ['ALL IN. Let’s go!'] },
    tells: { strong: ['Rocco’s leg stopped bouncing.', 'He’s already stacking chips he hasn’t won.'], weak: ['Rocco’s talking way too much. Even for Rocco.', 'He keeps glancing at your stack.'], none: ['Rocco is eating a sandwich. Hard to say.'] } },
];
const MODES = {
  cash: { start: 5000, perLevel: 10, levels: [[25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [500, 1000], [750, 1500], [1000, 2000]] },
  tourney: { start: 10000, perLevel: 6, levels: [[50, 100], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [600, 1200], [1000, 2000], [1500, 3000], [2500, 5000], [4000, 8000]] },
};
const ENTRY = 10000, PAYOUTS = [.5, .3, .2], REBUY_LEVELS = 3;
const NEEDLE = {
  'Vic Marlowe': ['Your move.', 'Clock’s running.', 'Take all the time you need. Then fold.'],
  'Sable Duquesne': ['Scared, darling?', 'Don’t be shy.', 'I’d hate to see you go.'],
  'Doc Halloran': ['Statistically, you should fold.', 'The odds are not your friend here.'],
  'Rocco Bianchi': ['You got NOTHING. Fold!', 'Come on, call me, call me!', 'Tick tock, tick tock.'],
};
const ORD = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const fmt = n => '$' + Math.round(n).toLocaleString('en-US');

/* ---------- waiting. every wait goes through here, so a hand can stop, pause while you are on another page, or be cut short ---------- */
let G = null, root = null, epoch = 0, speed = 1, auto = null, shown = false, wake_ = null, over = null, raiseTo = null, odds = false;
const ABORT = Symbol('abort'), pending = new Set();
const pick = a => a[Math.floor(Math.random() * a.length)], roundTo = (x, s) => Math.round(x / s) * s, short = p => p.human ? 'You' : p.name.split(' ')[0];
const store = () => (st.play ??= {});
const here = () => shown ? Promise.resolve() : new Promise(r => { const w = wake_; wake_ = () => { w?.(); r(); }; });
async function sleep(ms) {
  const e = epoch;
  if (speed) { await new Promise(r => setTimeout(r, ms * speed * (G.fast ? .12 : 1))); await here(); }
  if (e !== epoch) throw ABORT;
}
let humanResolve = null, nextResolve = null, bustResolve = null;
const waitFor = set => new Promise((res, rej) => { const x = { rej }; pending.add(x); set(v => { pending.delete(x); res(v); }); });
function abortAll() { epoch++; pending.forEach(p => p.rej(ABORT)); pending.clear(); humanResolve = nextResolve = bustResolve = null; }

function newGame(mode) {
  const M = MODES[mode];
  G = { mode, M, rebuys: 0, places: {}, lastAgg: null, sweat: -1, dealer: rint(5), handNo: 0, level: 0, sb: M.levels[0][0], bb: M.levels[0][1], board: [], deck: [], currentBet: 0, minRaise: M.levels[0][1],
    toAct: -1, log: [], highlight: null, showdown: false, revealAll: false, readsLeft: 0, readMode: false, odds: {}, over: false, bailouts: 0, between: false, bar: 'wait',
    players: [{ name: 'You', human: true }, ...PERSONAS.map(p => ({ name: p.name, persona: p }))].map((p, i) => ({ ...p, seat: i, chips: M.start, hole: [], bet: 0, totalIn: 0, folded: false, allIn: false, out: false, acted: false })) };
}
const P = () => G.players, me = () => G.players[0];
const nextSeat = (i, ok) => { for (let k = 1; k <= 5; k++) { const j = (i + k) % 5; if (ok(P()[j])) return j; } return -1; };
const inHand = () => P().filter(p => !p.folded), potTotal = () => P().reduce((a, p) => a + p.totalIn, 0), alive = () => P().filter(p => p.chips > 0);
function log(m) { G.log.push(m); if (G.log.length > 4) G.log.shift(); draw(); }
function say(p, text, read) { p.say = { text, read, till: Date.now() + (read ? 4800 : 2600) }; draw(); if (speed) setTimeout(draw, read ? 4850 : 2650); }
function putIn(p, amt) { amt = Math.min(amt, p.chips); p.chips -= amt; p.bet += amt; p.totalIn += amt; if (!p.chips) p.allIn = true; return amt; }

/* ---------- what a player may do ---------- */
function options(p) {
  const toCall = Math.max(0, G.currentBet - p.bet), maxTo = p.bet + p.chips, minTo = Math.min(maxTo, G.currentBet === 0 ? G.bb : G.currentBet + G.minRaise);
  // someone who has acted since the last full raise may only call a short all in, not raise again
  return { toCall, maxTo, minTo, canRaise: maxTo > G.currentBet && !p.acted && inHand().some(q => q !== p && !q.allIn) };
}
const legal = (p, v) => { const o = options(p); v = Math.round(v); return v >= o.maxTo ? o.maxTo : Math.max(o.minTo, Math.min(o.maxTo, v)); };

function decide(p) {
  const opp = inHand().length - 1; let eq = equity(p.hole, G.board, opp, G.board.length ? 320 : 240);
  p.lastEq = eq; p.lastEqKey = G.board.length; if (!G.board.length) eq = Math.min(1, eq * 1.15); eq += (Math.random() - .5) * .08;
  const rel = eq * (opp + 1), Q = p.persona, pot = potTotal(), { toCall, maxTo, canRaise } = options(p), r = Math.random(), few = p.chips < G.bb * 10;
  const size = f => { const v = legal(p, roundTo(G.currentBet + Math.max(G.minRaise, (pot + toCall) * f), G.sb)); return v > p.bet + p.chips * .7 ? maxTo : v; };
  if (toCall === 0) {
    if (canRaise && rel > 1.55 - Q.aggro * .45) return { type: 'raise', to: few && rel > 1.3 ? maxTo : size(.45 + Math.random() * .45) };
    if (canRaise && G.board.length && r < Q.bluff) return { type: 'raise', to: size(.5 + Math.random() * .25) };
    return { type: 'check' };
  }
  const price = Math.min(toCall, p.chips), potOdds = price / (pot + price);
  if (canRaise && rel > 1.85 - Q.aggro * .45 && Math.random() < .35 + Q.aggro * .5) return { type: 'raise', to: few ? maxTo : size(.65 + Math.random() * .5) };
  const fear = .13 * Math.min(1, price / (p.chips * .6)) * (1 - Q.aggro * .5); // big bets mean better hands than random ones
  if (eq > potOdds * (.9 + Q.tight) + .01 + fear) return { type: 'call' };
  if (canRaise && r < Q.bluff * .22 && toCall < p.chips * .25) return { type: 'raise', to: size(.8) };
  return { type: 'fold' };
}
function apply(p, a) {
  const L = p.persona?.lines, s = p.human ? '' : 's', o = options(p);
  if (a.type === 'raise' && !o.canRaise) a = { type: 'call' };
  if (a.type === 'check' && o.toCall) a = { type: 'fold' };
  if (a.type === 'call' && !o.toCall) a = { type: 'check' };
  if (a.type === 'fold') { p.folded = true; click('fold'); log(`${short(p)} fold${s}`); L && say(p, pick(L.fold)); }
  else if (a.type === 'check') { click('check'); log(`${short(p)} check${s}`); L && Math.random() < .4 && say(p, pick(L.check)); }
  else if (a.type === 'call') { const n = putIn(p, o.toCall); click('chips'); log(`${short(p)} call${s} ${fmt(n)}${p.allIn ? ', all in' : ''}`); L && Math.random() < .5 && say(p, pick(p.allIn ? L.allin : L.call)); }
  else {
    const was = G.currentBet; putIn(p, legal(p, a.to) - p.bet); click('chips');
    const by = p.bet - was; if (by >= G.minRaise) { G.minRaise = by; P().forEach(q => { if (q !== p) q.acted = false; }); }
    G.currentBet = Math.max(was, p.bet); G.lastAgg = p;
    log(`${short(p)} ${was ? 'raise' : 'bet'}${s}${was ? ' to' : ''} ${fmt(p.bet)}${p.allIn ? ', all in' : ''}`); L && say(p, pick(p.allIn ? L.allin : L.raise));
  }
  p.acted = true;
}
async function bettingRound(start) {
  P().forEach(p => p.acted = false);
  for (let i = start, guard = 0; guard < 500; guard++, i = (i + 1) % 5) {
    const can = P().filter(p => !p.folded && !p.allIn);
    if (inHand().length <= 1 || !can.length || can.every(p => p.acted && p.bet === G.currentBet) || can.length === 1 && can[0].bet >= G.currentBet) break;
    const p = P()[i]; if (p.folded || p.allIn || p.acted && p.bet === G.currentBet) continue;
    G.toAct = i; let a;
    if (p.human) {
      const n = G.currentBet - p.bet, w = G.lastAgg; if (w && !w.human && !w.folded && n >= Math.max(G.bb * 4, p.chips * .35) && Math.random() < .8) say(w, pick(NEEDLE[w.name]));
      raiseTo = null; G.bar = 'act'; draw(); a = auto ? auto(p, options(p)) : await waitFor(f => humanResolve = f);
    } else { G.bar = 'wait'; draw(); await sleep(me().folded ? 380 + Math.random() * 250 : 750 + Math.random() * 900); a = decide(p); }
    G.readMode = false; apply(p, a); G.toAct = -1; G.bar = 'wait'; draw(); await sleep(p.human ? 150 : 250);
  }
  G.toAct = -1;
}
// everyone left is all in and face up: play the rest of the board many times to see each real chance
function chances(iters = 1500) {
  const L = inHand(), used = new Set([...G.board, ...L.flatMap(p => p.hole)].map(c => c.id)), rest = FULL.filter(c => !used.has(c.id)), need = 5 - G.board.length, wins = L.map(() => 0); if (!need) iters = 1;
  for (let t = 0; t < iters; t++) {
    for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)), x = rest[k]; rest[k] = rest[j]; rest[j] = x; }
    const b = G.board.concat(rest.slice(0, need)), sc = L.map(p => evaluate(p.hole.concat(b)).score), top = Math.max(...sc), n = sc.filter(s => s === top).length; sc.forEach((s, i) => { if (s === top) wins[i] += 1 / n; });
  }
  L.forEach((p, i) => p.live = wins[i] / iters);
}
async function banner(a, b = '', ms = 1700) { G.banner = { a, b }; draw(); try { await sleep(ms); } finally { G.banner = null; draw(); } }
const collect = () => { P().forEach(p => p.bet = 0); G.currentBet = 0; G.minRaise = G.bb; };

async function playHand() {
  G.handNo++; const L = G.M.levels; let up = false;
  if (G.handNo > 1 && (G.handNo - 1) % G.M.perLevel === 0 && G.level < L.length - 1) { G.level++; up = true; }
  [G.sb, G.bb] = L[G.level];
  Object.assign(G, { deck: shuffle(FULL.slice()), board: [], highlight: null, showdown: false, revealAll: false, readMode: false, odds: {}, lastAgg: null, sweat: -1, fast: false, between: false, bar: 'wait', readsLeft: 0 });
  P().forEach(p => Object.assign(p, { hole: [], bet: 0, totalIn: 0, allIn: false, out: p.chips <= 0, folded: p.chips <= 0, acted: false, lastEq: null, live: null, hand: null, winner: false, say: null, had: p.chips }));
  draw(); if (up) await banner(`Blinds ${G.sb.toLocaleString('en-US')} and ${G.bb.toLocaleString('en-US')}`, G.mode === 'tourney' ? `Level ${G.level + 1}` : 'The stakes go up');
  const ok = q => !q.out; G.dealer = nextSeat(G.dealer, ok);
  const sbI = P().filter(ok).length === 2 ? G.dealer : nextSeat(G.dealer, ok), bbI = nextSeat(sbI, ok);
  await sleep(500); putIn(P()[sbI], G.sb); putIn(P()[bbI], G.bb); G.currentBet = G.minRaise = G.bb; click('chips'); log(`${short(P()[sbI])} post${sbI ? 's' : ''} ${G.sb}, ${short(P()[bbI])} post${bbI ? 's' : ''} ${G.bb}`); await sleep(420);
  for (let r = 0; r < 2; r++) for (let k = 1; k <= 5; k++) { const p = P()[(G.dealer + k) % 5]; if (p.out) continue; p.hole.push(G.deck.pop()); click('card'); draw(); await sleep(120); }
  G.readsLeft = 1; await bettingRound(nextSeat(bbI, ok));
  for (const [n, name] of [[3, 'Flop'], [1, 'Turn'], [1, 'River']]) {
    if (inHand().length <= 1) break; giveBack(); collect(); const can = inHand().filter(q => !q.allIn);
    if (can.length <= 1 && !G.revealAll) { G.revealAll = true; chances(); draw(); await banner('All in', inHand().some(p => p.human) ? 'Your stack is on this one' : 'And called'); }
    await sleep(G.revealAll ? n === 1 ? 1500 : 1000 : 420); G.deck.pop();
    for (let k = 0; k < n; k++) { G.board.push(G.deck.pop()); if (G.revealAll && n === 1) { G.sweat = G.board.length - 1; draw(); await sleep(1100); G.sweat = -1; } click('card'); draw(); await sleep(170); }
    if (G.revealAll) chances(); log(`${name}: ${G.board.slice(-n).map(c => RD[c.r] + SU[c.s]).join(' ')}`); G.readsLeft = 1; G.readMode = false;
    if (can.length >= 2) await bettingRound(nextSeat(G.dealer, ok));
  }
  giveBack(); collect(); settle();
}
// chips nobody called go back to whoever bet them. they were never won
function giveBack() { const [a, b] = P().slice().sort((x, y) => y.totalIn - x.totalIn), n = a.totalIn - b.totalIn; if (n <= 0) return; a.totalIn -= n; a.bet = Math.max(0, a.bet - n); a.chips += n; a.allIn = false; if (inHand().length > 1) log(`${fmt(n)} comes back to ${a.human ? 'you' : short(a)}`); }
function settle() {
  const live = inHand(); G.bar = 'wait'; click('win');
  if (live.length === 1) { const w = live[0], n = potTotal(); w.chips += n; w.winner = true; P().forEach(p => p.totalIn = 0); log(`${short(w)} take${w.human ? '' : 's'} ${fmt(n)}`); w.persona && say(w, pick(w.persona.lines.win)); return; }
  G.showdown = true; live.forEach(p => { p.ev = evaluate(p.hole.concat(G.board)); p.hand = describe(p.ev); });
  const levels = [...new Set(live.map(p => p.totalIn))].sort((a, b) => a - b), won = new Map(), all = potTotal(), order = [1, 2, 3, 4, 5].map(k => P()[(G.dealer + k) % 5]); let prev = 0, paid = 0, first = null;
  levels.forEach((lv, i) => {
    let n = P().reduce((a, p) => a + Math.max(0, Math.min(p.totalIn, lv) - prev), 0); if (i === levels.length - 1) n = all - paid;
    const el = live.filter(p => p.totalIn >= lv), top = Math.max(...el.map(p => p.ev.score)), ws = order.filter(p => el.includes(p) && p.ev.score === top), each = Math.floor(n / ws.length);
    ws.forEach((w, k) => won.set(w, (won.get(w) || 0) + each + (k ? 0 : n - each * ws.length))); first ??= ws; paid += n; prev = lv;
  });
  G.highlight = new Set(first.flatMap(w => best5(w.hole.concat(G.board)).map(c => c.id)));
  won.forEach((n, w) => { w.chips += n; w.winner = true; }); P().forEach(p => p.totalIn = 0);
  [...won].sort((a, b) => a[1] - b[1]).forEach(([w, n]) => { log(`${short(w)} win${w.human ? '' : 's'} ${fmt(n)} with ${w.hand}`); w.persona && say(w, pick(w.persona.lines.win)); });
}
async function loop() {
  try { while (true) {
    await playHand(); G.between = true; draw(); await knocked();
    if (P().every(p => p.human || p.chips <= 0)) { await sleep(800); return finish(G.mode === 'tourney' ? 'twin' : 'sweep'); }
    if (me().chips <= 0) { await sleep(900); if (G.mode === 'tourney' && !canRebuy()) return finish('tbust'); ending(G.mode === 'tourney' ? 'rebuy' : 'bust'); if (auto) { auto.bust?.(); continue; } await waitFor(f => bustResolve = f); continue; }
    G.bar = 'next'; draw(); if (!auto) await waitFor(f => nextResolve = f); else if (auto.stop?.()) return;
  } } catch (e) { if (e !== ABORT) throw e; }
}

/* ---------- knockouts, money and the book ---------- */
const pool = () => (5 + G.rebuys) * ENTRY, prizeFor = k => k <= PAYOUTS.length ? Math.round(pool() * PAYOUTS[k - 1]) : 0, canRebuy = () => G.mode === 'tourney' && !G.rebuys && G.level < REBUY_LEVELS;
async function knocked() {
  const T = G.mode === 'tourney', gone = P().filter(p => p.chips <= 0 && !(p.name in G.places)).sort((a, b) => a.had - b.had), left = alive().length;
  for (let i = 0; i < gone.length; i++) { const p = gone[i], k = left + gone.length - i; if (p.human) { p.out = true; if (!T || canRebuy()) continue; } G.places[p.name] = k; p.out = true; draw(); if (!p.human) await banner(p.name, T ? `Out in ${ORD(k)}${prizeFor(k) ? `, ${fmt(prizeFor(k))}` : ''}` : 'Busted, and off to get a coat', 1900); }
  if (T && !G.bubble && alive().length === PAYOUTS.length + 1 && me().chips > 0) { G.bubble = true; await banner('Four left', 'Three get paid', 2200); }
  if (T && !G.heads && alive().length === 2 && me().chips > 0) { G.heads = true; await banner('Heads up', `You and ${alive().find(p => !p.human).name}, ${fmt(prizeFor(1))} on the line`, 2200); }
}
const BAIL = 1500, BAIL_UNDER = 1000, BAIL_LINES = ['Cousin Sal slides you an envelope with $1,500', 'A guy who owes you from Atlantic City drops $1,500 and walks out', 'Your old roommate sighs, then wires $1,500', 'Mickey from the bar upstairs fronts you $1,500, until Friday'];
const invested = () => G.M.start + BAIL * G.bailouts, canBail = () => G && !G.over && G.mode === 'cash' && G.between && me().chips < BAIL_UNDER, canLeave = () => G && !G.over && G.mode === 'cash' && G.between && me().chips > 0;
function bailout() { if (!canBail()) return; me().chips += BAIL; me().out = false; G.bailouts++; over = null; log(pick(BAIL_LINES)); const f = bustResolve; bustResolve = null; f?.(); }
function rebuy() { if (!bustResolve || !canRebuy()) return; G.rebuys++; me().chips = G.M.start; me().out = false; over = null; log(`You are back in. The pool is now ${fmt(pool())}`); const f = bustResolve; bustResolve = null; f(); }
function finish(kind) {
  abortAll(); G.over = true; let r;
  if (G.mode === 'tourney') { const k = kind === 'twin' ? 1 : G.places.You || alive().length + 1; G.places.You = k; r = { place: k, prize: prizeFor(k), net: prizeFor(k) - ENTRY * (1 + G.rebuys), hands: G.handNo, t: Date.now() }; }
  else r = { cash: me().chips, net: me().chips - invested(), hands: G.handNo, calls: G.bailouts, t: Date.now() };
  if (!auto) { const k = G.mode === 'tourney' ? 'cups' : 'book'; store()[k] = [...store()[k] || [], r].sort((a, b) => k === 'cups' ? a.place - b.place || b.prize - a.prize || a.hands - b.hands : b.net - a.net).slice(0, 10); saveState(); }
  ending(kind, r);
}
const signed = n => !n ? 'even' : `${n >= 0 ? 'up' : 'down'} ${fmt(Math.abs(n))}`;
function ending(kind, r) {
  const T = G.mode === 'tourney', lead = P().filter(p => !p.human && p.chips > 0).sort((a, b) => b.chips - a.chips)[0]?.name || 'Someone', more = T ? [['ph_new', 'tourney', 'New tournament'], ['ph_new', 'cash', 'Cash game']] : [['ph_new', 'cash', 'New night'], ['ph_new', 'tourney', 'Tournament']];
  over = { kind, r, ...{
    bust: () => ({ a: 'Cleaned out', b: `${lead} is already counting it. ${G.bailouts ? `You have made ${many(G.bailouts, 'call')} for money tonight.` : 'You could call someone for money.'}`, B: [['ph_bail', '', `Call for ${fmt(BAIL)}`], ['ph_walk', '', 'Walk away']] }),
    rebuy: () => ({ a: 'Busted, for now', b: `One more ${fmt(ENTRY)} buys ${G.M.start.toLocaleString('en-US')} new chips. You only get one.`, B: [['ph_rebuy', '', 'Buy back in'], ['ph_accept', '', 'Take the loss']] }),
    twin: () => ({ a: 'Last one standing', b: `The pool pays ${fmt(r.prize)}. Vic nods once and leaves without a word.` }),
    tbust: () => ({ a: `Out in ${ORD(r.place)}`, b: r.prize ? `${fmt(r.prize)} for ${ORD(r.place)}, ${signed(r.net)} on the night.` : r.place === PAYOUTS.length + 1 ? 'One place from getting paid.' : `${lead} has the chip lead, and you have a long walk to the car.` }),
    sweep: () => ({ a: 'You own the room', b: `${fmt(r.cash)} in your jacket, ${signed(r.net)} on the night.` }),
    cash: () => ({ a: `You leave with ${fmt(r.cash)}`, b: `${signed(r.net)[0].toUpperCase() + signed(r.net).slice(1)} after ${many(r.hands, 'hand')}.` }),
    walk: () => ({ a: 'Out the back door', b: `Down ${fmt(invested())}. Tonight does not go in the book.` }) }[kind]() };
  over.B ??= more; draw(true);
}
function start(mode) { abortAll(); newGame(mode); over = null; raiseTo = null; draw(true); loop(); }

/* ---------- the cards. drawn, so they look the same on every Mac ---------- */
const SHAPE = ['M50 4C45 20 9 40 9 63c0 14 10 22 21 22 8 0 14-4 17-10-1 9-5 16-11 21h28c-6-5-10-12-11-21 3 6 9 10 17 10 11 0 21-8 21-22C91 40 55 20 50 4z', 'M50 94C44 76 8 60 8 32 8 17 18 7 31 7c9 0 16 6 19 15C53 13 60 7 69 7c13 0 23 10 23 25 0 28-36 44-42 62z', 'M50 3C59 21 71 37 85 50 71 63 59 79 50 97 41 79 29 63 15 50 29 37 41 21 50 3z', 'M50 5a21 21 0 0 1 18 32 21 21 0 1 1-13 32c1 11 5 20 12 26H33c7-6 11-15 12-26a21 21 0 1 1-13-32A21 21 0 0 1 50 5z'];
const INK = ['#15181c', '#c3202c', '#c3202c', '#15181c'], suit = (s, x, y, w, flip) => `<path d="${SHAPE[s]}" fill="${INK[s]}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${w / 100}) translate(-50 -50)"/>`;
const PIPS = { 2: [[2, 0], [2, 6]], 3: [[2, 0], [2, 3], [2, 6]], 4: [[1, 0], [3, 0], [1, 6], [3, 6]], 5: [[1, 0], [3, 0], [2, 3], [1, 6], [3, 6]], 6: [[1, 0], [3, 0], [1, 3], [3, 3], [1, 6], [3, 6]], 7: [[1, 0], [3, 0], [2, 1.5], [1, 3], [3, 3], [1, 6], [3, 6]], 8: [[1, 0], [3, 0], [2, 1.5], [1, 3], [3, 3], [2, 4.5], [1, 6], [3, 6]], 9: [[1, 0], [3, 0], [1, 2], [3, 2], [2, 3], [1, 4], [3, 4], [1, 6], [3, 6]], 10: [[1, 0], [3, 0], [2, 1], [1, 2], [3, 2], [1, 4], [3, 4], [2, 5], [1, 6], [3, 6]] };
// a court card is half a person drawn twice, the second time upside down
function court(r, s) {
  const R = s === 1 || s === 2, a = R ? '#c3202c' : '#1d3f78', b = R ? '#1d3f78' : '#c3202c', y = '#e3ac2f', k = '#15181c', skin = '#f7dcc0', hair = r === 13 ? '#8a8f96' : r === 12 ? '#b5651d' : '#d9a441', L = `stroke="${k}" stroke-width="1.3" stroke-linejoin="round"`;
  const robe = `<path d="M44 175V150c2-16 20-24 36-27l20 14 20-14c16 3 34 11 36 27v25z" fill="${a}" ${L}/><path d="M80 123l20 52 20-52-20 12z" fill="${y}" ${L}/>${[0, 1, 2, 3].map(i => `<path d="M${52 + i * 3} ${150 + i * 7}l10-6 6 9-9 7z" fill="${i % 2 ? y : b}" ${L}/><path d="M${148 - i * 3} ${150 + i * 7}l-10-6-6 9 9 7z" fill="${i % 2 ? y : b}" ${L}/>`).join('')}<circle cx="100" cy="148" r="4.500" fill="${b}" ${L}/><circle cx="100" cy="163" r="4.500" fill="${b}" ${L}/>`;
  const face = `<path d="M84 82h32v22c0 13-9 22-16 22s-16-9-16-22z" fill="${skin}" ${L}/><path d="M89 95h7M104 95h7" stroke="${k}" stroke-width="1.800" stroke-linecap="round"/><circle cx="92.500" cy="98" r="1.700" fill="${k}"/><circle cx="107.500" cy="98" r="1.700" fill="${k}"/><path d="M100 97l-2.500 9h5" fill="none" stroke="${k}" stroke-width="1.200"/><path d="M95.500 112q4.500 2.600 9 0" fill="none" stroke="${b === '#c3202c' ? b : a}" stroke-width="2.200" stroke-linecap="round"/>`;
  const top = r === 13 ? `<path d="M80 84c-6 14-5 30 2 38l5-6c-3-9-3-20-1-32zM120 84c6 14 5 30-2 38l-5-6c3-9 3-20 1-32z" fill="${hair}" ${L}/>${face}<path d="M86 108c2 16 8 25 14 27 6-2 12-11 14-27-4 5-9 6-14 5-5 1-10 0-14-5z" fill="${hair}" ${L}/><path d="M95 114q5 2 10 0" stroke="${a}" stroke-width="2" fill="none"/><path d="M76 84V58l12 12 12-18 12 18 12-12v26z" fill="${y}" ${L}/><path d="M76 84h48v-7H76z" fill="${b}" ${L}/><circle cx="76" cy="57" r="3" fill="${a}" ${L}/><circle cx="100" cy="51" r="3.500" fill="${a}" ${L}/><circle cx="124" cy="57" r="3" fill="${a}" ${L}/><path d="M146 172V78l4-12 4 12v94z" fill="#dfe5ea" ${L}/><path d="M138 128h24v6h-24z" fill="${y}" ${L}/>`
    : r === 12 ? `<path d="M80 80c-9 13-9 38 0 50h11l-3-46zM120 80c9 13 9 38 0 50h-11l3-46z" fill="${hair}" ${L}/>${face}<path d="M80 84c2-12 38-12 40 0-8-4-32-4-40 0z" fill="${hair}" ${L}/><path d="M80 77l-3-17 10 8 6-13 7 11 7-11 6 13 10-8-3 17c-12-5-28-5-40 0z" fill="${y}" ${L}/><circle cx="100" cy="68" r="3" fill="${a}" ${L}/><path d="M88 128c8 6 16 6 24 0" fill="none" stroke="${y}" stroke-width="3"/><path d="M148 150V122" stroke="#3d7a45" stroke-width="2.500"/>${[0, 72, 144, 216, 288].map(q => `<circle cx="148" cy="107" r="5.500" fill="${b}" ${L} transform="rotate(${q} 148 114)"/>`).join('')}<circle cx="148" cy="114" r="4" fill="${y}" ${L}/>`
    : `<path d="M81 82c-7 10-6 28-1 38 6 2 9-2 9-6l-3-32zM119 82c7 10 6 28 1 38-6 2-9-2-9-6l3-32z" fill="${hair}" ${L}/>${face}<path d="M76 80c0-16 12-24 26-24 13 0 23 7 23 20l-3 6c-12-5-30-6-43 0z" fill="${b}" ${L}/><path d="M77 82c13-6 32-6 46 0v-6c-14-6-33-6-46 0z" fill="${y}" ${L}/><path d="M118 60c12-8 20-4 24 4-9-1-15 2-20 8z" fill="${a}" ${L}/><path d="M50 172V84" stroke="${k}" stroke-width="3.500"/><path d="M50 84c-8-6-8-18 0-26 8 8 8 20 0 26z" fill="#dfe5ea" ${L}/><path d="M42 88h16v5H42z" fill="${y}" ${L}/>`;
  const half = `${robe}${top}${suit(s, 58, r === 11 ? 106 : 62, 23)}`;
  return `<rect x="35" y="35" width="130" height="210" rx="3" fill="#fffdf6" stroke="#1d3f78" stroke-width="1.400"/><clipPath id="hc"><path d="M35.700 35.700h128.600V140H35.700z"/></clipPath><g clip-path="url(#hc)">${half}</g><g transform="rotate(180 100 140)"><g clip-path="url(#hc)">${half}</g></g><path d="M36 140h128" stroke="${k}" stroke-width="1.300"/>`;
}
const art = {}, picture = c => art[c.id] ??= (() => {
  const mid = c.r > 10 && c.r < 14 ? court(c.r, c.s) : c.r === 14 ? suit(c.s, 100, 140, c.s ? 74 : 112) + (c.s ? '' : `<path d="${SHAPE[0]}" fill="none" stroke="#fff" stroke-width="2.500" transform="translate(100 140) scale(.86) translate(-50 -50)"/>${suit(1, 100, 146, 22).replace('#c3202c', '#fff')}`) : PIPS[c.r].map(([x, y]) => suit(c.s, 60 + (x - 1) * 40, 52 + y * 29.33, 36, y > 3)).join('');
  const corner = `<text x="19" y="37" text-anchor="middle" font-size="${c.r === 10 ? 31 : 35}" font-weight="600" ${c.r === 10 ? 'letter-spacing="-3"' : ''} fill="${INK[c.s]}" font-family="ui-serif,Georgia,serif">${RD[c.r]}</text>${suit(c.s, 19, 54, 22)}`;
  return `<svg viewBox="0 0 200 280" aria-hidden="true">${mid}${corner}<g transform="rotate(180 100 140)">${corner}</g></svg>`;
})();
const BACK = `<svg viewBox="0 0 200 280" aria-hidden="true"><rect x="11" y="11" width="178" height="258" rx="8" fill="#1b2a41"/>${(() => { let h = ''; for (let j = 0; j < 23; j++) for (let i = 0; i < 16; i++) { const x = 21 + i * 10.55, y = 20.500 + j * 10.85, d = Math.hypot((x - 100) / 78, (y - 140) / 118); h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.1 + 2.5 * Math.abs(Math.sin(d * 5.2))).toFixed(2)}" fill="#f4f1e8"/>`; } return h; })()}</svg>`;

/* ---------- the table. everything is made once and then only changed, so nothing blinks and no click is lost ---------- */
const el = (c, p, t = 'div') => { const e = document.createElement(t); e.className = c; p?.append(e); return e; }, text = (e, x) => { if (e.textContent !== x) e.textContent = x; }, on = (e, c, v) => e.classList.toggle(c, !!v);
let U = null;
function build() {
  root = el('felt'); U = { seats: [], bets: [], board: el('hb', root), pot: el('hpot', root), log: el('hlog', root), hud: el('hud', root), tools: el('tools far play', root), bar: el('hbar', root), note: el('pnote', root) };
  for (let i = 0; i < 5; i++) { const s = el('hs' + (i ? '' : ' mine'), root); s.dataset.seat = i; U.seats.push({ s, cards: el('hc', s), name: el('hn', s), chips: el('hm', s), hand: el('hh', s), say: el('hy', s) }); U.bets.push(el('hbet', root)); }
  U.dealer = el('hd', root); text(U.dealer, 'D'); U.hud.innerHTML = '<b></b><span></span>';
  root.addEventListener('click', e => { const s = e.target.closest('.hs'); if (s && G?.readMode) read(+s.dataset.seat); });
  root.addEventListener('change', e => e.target.blur()); // so the keys work again after the slider
  root.addEventListener('input', e => { if (e.target.matches('.hr')) { const o = options(me()), v = +e.target.value; raiseTo = v >= o.maxTo ? o.maxTo : Math.max(o.minTo, roundTo(v, G.sb)); label(); } });
}
let geo = {};
function layout() {
  const k = Math.max(.7, Math.min(1.25, W / 1280, H / 800)), cx = W / 2, cy = H * .445, rx = Math.min(W * .345, 520 * k), ry = Math.min(H * .3, 262 * k); geo = { k, cx, cy, rx, ry }; root.style.setProperty('--k', k);
  const at = [[cx, cy + ry * 1.04], [cx - rx * 1.05, cy + ry * .12], [cx - rx * .5, cy - ry * .98], [cx + rx * .5, cy - ry * .98], [cx + rx * 1.05, cy + ry * .12]];
  at.forEach(([x, y], i) => { U.seats[i].s.style.transform = `translate(${x}px,${y}px)`; const f = i ? i === 1 || i === 4 ? .6 : .5 : .47; U.bets[i].style.transform = `translate(${cx + (x - cx) * f}px,${cy + (y - cy) * f + (i > 1 && i < 4 ? 16 * k : 0)}px)`; });
  geo.at = at; U.board.style.transform = `translate(${cx}px,${cy - 4}px)`; U.pot.style.transform = `translate(${cx}px,${cy - 82 * k}px)`;
}
// put these cards here. a card that is already there is left alone
function cards(box, L, key) {
  const want = L.map((c, i) => c === null ? `${key}back${i}` : c ? 'c' + c.id : 'gap' + i);
  want.forEach((w, i) => { let e = box.children[i]; if (e?.dataset.w === w) return; const c = L[i], n = document.createElement('div'), turned = e?.classList.contains('back') && c; n.dataset.w = w; n.className = c === undefined ? 'gap' : `card ${c ? '' : 'back'} ${turned ? 'flip' : 'deal'}`; if (c !== undefined) n.innerHTML = c ? picture(c) : BACK; if (c) { n.setAttribute('role', 'img'); n.setAttribute('aria-label', `${RN[c.r]} of ${['spades', 'hearts', 'diamonds', 'clubs'][c.s]}`); } e ? e.replaceWith(n) : box.append(n); });
  while (box.children.length > want.length) box.lastChild.remove();
  L.forEach((c, i) => { const e = box.children[i]; on(e, 'dim', c && G.highlight && !G.highlight.has(c.id)); on(e, 'best', c && G.highlight?.has(c.id)); });
}
function win() { const m = me(); if (m.folded || !m.hole.length || m.hole.length < 2) return null; const n = inHand().length - 1, k = `${G.handNo} ${G.board.length} ${n}`; return n ? { eq: G.odds[k] ??= equity(m.hole, G.board, n, 900), n } : null; }
let barKey = '';
function draw(all) {
  if (!root || !shown || !speed) return; const T = Date.now();
  if (!G) { on(root, 'empty', true); return note(); } on(root, 'empty', false);
  P().forEach((p, i) => {
    const u = U.seats[i], show = p.human || !p.folded && (G.showdown || G.revealAll); cards(u.cards, p.out && !p.hole.length ? [] : p.hole.map(c => show ? c : null), i);
    text(u.name, p.name); text(u.chips, p.out && !p.chips ? 'Out' : p.allIn && !p.winner ? 'All in' : fmt(p.chips));
    text(u.hand, G.showdown && p.hand && !p.folded ? p.hand[0].toUpperCase() + p.hand.slice(1) : G.revealAll && !p.folded && p.live != null && !G.showdown ? `${Math.round(p.live * 100)}%` : p.folded && !p.out && p.hole.length ? 'Folded' : p.human && odds && win() && !G.showdown ? `${Math.round(win().eq * 100)}% to win` : '');
    const y = p.say && p.say.till > T ? p.say : null; if (y) text(u.say, y.text); on(u.say, 'on', y); on(u.say, 'tell', y?.read);
    on(u.s, 'act', G.toAct === i); on(u.s, 'fold', p.folded); on(u.s, 'win', p.winner); on(u.s, 'pickme', G.readMode && !p.human && !p.folded);
    text(U.bets[i], p.bet ? fmt(p.bet) : ''); on(U.bets[i], 'on', p.bet);
  });
  cards(U.board, [0, 1, 2, 3, 4].map(i => i === G.sweat ? null : G.board[i]), 'b'); const pot = P().reduce((a, p) => a + p.totalIn - p.bet, 0); text(U.pot, pot ? `Pot ${fmt(pot)}` : '');
  const [dx, dy] = geo.at[G.dealer], k = geo.k; U.dealer.style.transform = `translate(${dx + (geo.cx - dx) * .24 + (G.dealer ? 0 : 120 * k)}px,${dy + (geo.cy - dy) * .24 + (G.dealer ? 34 * k : 0)}px)`;
  const L = G.log.join('\n'); if (U.log.dataset.x !== L) { U.log.dataset.x = L; U.log.replaceChildren(...G.log.map(x => { const e = document.createElement('p'); e.textContent = x; return e; })); }
  const up = G.M.perLevel - (Math.max(1, G.handNo) - 1) % G.M.perLevel; text(U.hud.children[0], `Hand ${G.handNo}`); text(U.hud.children[1], `Blinds ${G.sb} and ${G.bb}${G.level < G.M.levels.length - 1 ? `, up in ${many(up, 'hand')}` : ''}${G.mode === 'tourney' ? `. ${alive().length} of 5 left, pool ${fmt(pool())}` : ''}`);
  const Q = [['ph_odds', odds ? 'Hide my odds' : 'Show my odds'], ...(G.readsLeft > 0 && !me().folded && !G.between && G.board.length + me().hole.length > 1 ? [['ph_read', G.readMode ? 'Pick someone' : 'Read someone']] : []), ...(canBail() && !over ? [['ph_bail', `Call for ${fmt(BAIL)}`]] : []), ...(canLeave() && !over ? [['ph_cash', 'Cash out']] : []), ['ph_reset', G.sure ? 'Yes, start over' : 'Start over'], ['p_mute', store().mute ? 'Sound on' : 'Sound off'], ['p_back', 'All games']], h = `<div>${Q.map(([a, x]) => btn(a, '', x)).join('')}</div>`; if (U.tools.dataset.h !== h) { U.tools.dataset.h = h; U.tools.innerHTML = h; }
  bar(all); note();
}
const kbd = k => `<i>${k}</i>`;
function bar(all) {
  const m = me(), o = options(m), key = over || G.sure && 0 ? 'none' : G.bar === 'act' ? ['act', G.handNo, G.board.length, G.currentBet, m.bet, m.chips].join() : G.bar === 'next' ? 'next' : `wait${G.toAct}${m.folded}${G.fast}`; if (key === barKey && !all) return; barKey = key; let h = '';
  if (key === 'none') h = ''; else if (G.bar === 'act') {
    raiseTo ??= o.minTo; h = `<button data-a="ph_fold">Fold${kbd('F')}</button><button data-a="ph_call">${o.toCall ? o.toCall >= m.chips ? `Call all in, ${fmt(m.chips)}` : `Call ${fmt(o.toCall)}` : 'Check'}${kbd('C')}</button>${o.canRaise ? `<div class="hz"><input type="range" class="hr" min="${o.minTo}" max="${o.maxTo}" step="1" value="${raiseTo}" aria-label="How much"><div><button data-a="ph_size" data-id=".5">Half pot</button><button data-a="ph_size" data-id="1">Pot</button><button data-a="ph_size" data-id="all">All in</button></div></div><button class="btn" data-a="ph_raise"></button>` : ''}`;
  } else if (G.bar === 'next') h = `<button class="btn" data-a="ph_next">Deal the next hand</button>`; else { const w = G.toAct > 0 ? P()[G.toAct] : null; h = `<span>${w ? `${w.name} is thinking` : ''}</span>${m.folded && !G.between && !G.fast && !m.out ? `<button data-a="ph_skip">Skip ahead${kbd('Space')}</button>` : ''}`; }
  U.bar.innerHTML = h; label();
}
function label() { const b = U.bar.querySelector('[data-a=ph_raise]'); if (!b) return; const o = options(me()); b.innerHTML = `${raiseTo >= o.maxTo ? 'All in for' : G.currentBet ? 'Raise to' : 'Bet'} ${fmt(raiseTo)}`; const r = U.bar.querySelector('.hr'); if (+r.value !== raiseTo) r.value = raiseTo; r.style.setProperty('--f', `${(raiseTo - o.minTo) / Math.max(1, o.maxTo - o.minTo) * 100}%`); }
const table = (L, cup) => L?.length ? `<table>${L.slice(0, 5).map(r => `<tr${over?.r?.t === r.t ? ' class="now"' : ''}><td>${cup ? ORD(r.place) : fmt(r.cash)}</td><td>${cup ? r.prize ? fmt(r.prize) : 'No prize' : signed(r.net)}</td><td>${many(r.hands, 'hand')}</td><td>${new Date(r.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td></tr>`).join('')}</table>` : '';
function note() {
  let h = '';
  if (!G) h = `<h1>Cash game or tournament</h1><p>Cash starts you with ${fmt(MODES.cash.start)}, and you leave when you like. In a tournament five sit down and three get paid.</p>${acts(btn('ph_new', 'cash', 'Cash game', 'btn'), btn('ph_new', 'tourney', 'Tournament'), btn('p_back', '', 'All games'))}<div class="regs">${PERSONAS.map(p => `<p><b>${p.name}</b>${p.blurb}</p>`).join('')}</div>`;
  else if (over) h = `<h1>${over.a}</h1><p>${over.b}</p>${acts(...over.B.map(([a, i, x], n) => btn(a, i, x, n ? '' : 'btn')))}${over.r ? table(G.mode === 'tourney' ? store().cups : store().book, G.mode === 'tourney') : ''}`;
  else if (G.banner) h = `<b>${G.banner.a}</b><span>${G.banner.b}</span>`;
  if (h) { if (U.note.dataset.h !== h) { U.note.dataset.h = h; U.note.innerHTML = h; } } on(U.note, 'on', h); on(U.note, 'end', !G || over); on(root, 'quiet', !G || over);
}

/* ---------- what you do ---------- */
function act_(a) { const f = humanResolve; if (!f || over) return false; humanResolve = null; f(a); return true; }
function read(i) {
  const p = P()[i]; if (!G.readMode || p.human || p.folded || G.readsLeft <= 0) return; G.readMode = false; G.readsLeft--; const n = inHand().length - 1, rel = (p.lastEq != null && p.lastEqKey === G.board.length ? p.lastEq : equity(p.hole, G.board, n, 300)) * (n + 1), F = p.persona.face;
  let k = rel > 1.35 ? 'strong' : rel < .8 ? 'weak' : 'none'; if (Math.random() < F * .35) k = 'none'; else if (k !== 'none' && Math.random() < F * .3) k = k === 'strong' ? 'weak' : 'strong'; say(p, pick(p.persona.tells[k]), true);
}
const click = k => PLAY.sfx(t => { if (!shown || !speed) return; const { tone, rush } = PLAY; if (k === 'card') rush(t, .045, .16, 'highpass', 3200); else if (k === 'chips') for (let i = 0; i < 4; i++) tone(t + i * .032, 2500 + i * 190, 2300, .03, .05, 'triangle'); else if (k === 'check') { tone(t, 190, 120, .05, .25); tone(t + .1, 190, 120, .05, .2); } else if (k === 'fold') rush(t, .09, .1, 'bandpass', 1500); else if (k === 'win') for (let i = 0; i < 7; i++) tone(t + i * .04, 2200 + i * 140, 2000, .04, .05, 'triangle'); });
function act(a, x) {
  if (!a.startsWith('ph_')) return false; const o = G && !over ? options(me()) : null;
  if (a !== 'ph_reset' && G) G.sure = false;
  if (a === 'ph_new') start(x); else if (a === 'ph_fold') act_({ type: 'fold' }); else if (a === 'ph_call') act_({ type: o.toCall ? 'call' : 'check' }); else if (a === 'ph_raise') act_({ type: 'raise', to: raiseTo ?? o.minTo });
  else if (a === 'ph_size') { raiseTo = x === 'all' ? o.maxTo : legal(me(), roundTo(G.currentBet + +x * (potTotal() + o.toCall), G.sb)); label(); }
  else if (a === 'ph_next') { const f = nextResolve; nextResolve = null; f?.(); } else if (a === 'ph_skip') { G.fast = true; draw(); }
  else if (a === 'ph_odds') { odds = !odds; draw(); } else if (a === 'ph_read') { G.readMode = !G.readMode; draw(); }
  else if (a === 'ph_bail') bailout(); else if (a === 'ph_rebuy') rebuy(); else if (a === 'ph_accept') { G.places.You = alive().length + 1; finish('tbust'); } else if (a === 'ph_walk') { abortAll(); G.over = true; ending('walk'); }
  else if (a === 'ph_cash') { if (canLeave()) finish('cash'); } else if (a === 'ph_reset') { if (G.over || G.sure) start(G.mode); else { G.sure = true; draw(); const g = G; setTimeout(() => { if (G === g && G.sure) { G.sure = false; draw(); } }, 3500); } }
  return true;
}
function key(e, k) {
  if (k === 'Escape') { PLAY.back(); return true; } if (/^Arrow/.test(k) && !humanResolve) return true; if (!G) return k.length === 1 && k !== ' '; if (e.repeat && !/^Arrow/.test(k)) return true; const b = document.activeElement?.tagName === 'BUTTON' && (k === 'Enter' || k === ' ');
  if (over) return !b && k !== 'Tab' && k !== 'Enter' && k.length === 1;
  if (k === ' ') { if (nextResolve) act('ph_next'); else if (me().folded && !G.between) act('ph_skip'); else return !b; return true; }
  if (humanResolve) { const o = options(me()); if (k === 'f') return act('ph_fold'); if (k === 'c') return act('ph_call'); if (o.canRaise) { if (k === 'r') return act('ph_raise'); const n = { ArrowRight: G.bb, ArrowUp: G.bb, ArrowLeft: -G.bb, ArrowDown: -G.bb }[k]; if (n) { raiseTo = legal(me(), (raiseTo ?? o.minTo) + n); label(); return true; } if (k === 'a') return act('ph_size', 'all'); } }
  return k.length === 1 && k !== ' ' || /^Arrow/.test(k);
}
function order(q) {
  const go = (a, x) => () => { act(a, x); return ''; }; let m;
  if (!G || over) return /^cash(?: game)?$/.test(q) ? go('ph_new', 'cash') : /^(?:a )?tournament$/.test(q) ? go('ph_new', 'tourney') : null;
  if (/^(?:deal|next(?: hand)?|deal (?:the )?next(?: hand)?|deal me in|again)$/.test(q) && nextResolve) return go('ph_next'); if (/^skip(?: ahead)?$/.test(q)) return go('ph_skip');
  if (/^(?:show |hide )?(?:me )?(?:my |the )?odds$|^what are my odds$/.test(q)) return go('ph_odds'); if (/^cash (?:me )?out$/.test(q)) return go('ph_cash'); if (m = /^read (vic|sable|doc|rocco)$/.exec(q)) return () => { const i = P().findIndex(p => p.name.toLowerCase().startsWith(m[1])); G.readMode = true; read(i); draw(); return ''; };
  if (!humanResolve) return null; if (/^(?:i )?fold$/.test(q)) return go('ph_fold'); if (/^(?:i )?(?:call|check)(?: it)?$/.test(q)) return go('ph_call'); const o = options(me()); if (!o.canRaise) return null;
  if (/^(?:i'm |i am )?all in$/.test(q)) return () => { act_({ type: 'raise', to: o.maxTo }); return ''; }; if (/^(?:raise|bet)$/.test(q)) return go('ph_raise'); if (/^(?:raise |bet )?(?:the )?(half(?: the)? )?pot$/.test(q)) return () => { act('ph_size', /half/.test(q) ? '.5' : '1'); act('ph_raise'); return ''; };
  if (m = /^(?:raise|bet)(?: it)?( to)? \$?([\d,]+)$/.exec(q)) return () => { const n = +m[2].replace(/,/g, ''); act_({ type: 'raise', to: legal(me(), m[1] || !G.currentBet ? n : G.currentBet + n) }); return ''; }; return null;
}
function view() {
  if (!root) build(); queueMicrotask(() => { const b = $('#hz'); if (b && root.parentNode !== b) b.append(root); if (b) { layout(); barKey = ''; draw(true); } });
  const k = Math.max(.7, Math.min(1.25, W / 1280, H / 800)), cx = W / 2, cy = H * .445, rx = Math.min(W * .345, 520 * k), ry = Math.min(H * .3, 262 * k), pts = [], at = (a, f) => { const c = Math.cos(a), d = Math.sin(a); return [cx + Math.sign(c) * Math.abs(c) ** .8 * rx * f, cy + Math.sign(d) * Math.abs(d) ** .8 * ry * f]; }, put = (a, f, s, v) => pts.push([...at(a, f), s, v]);
  // walk the edge once so the dots sit the same distance apart all the way round
  const run = [0], N = 2000; for (let i = 1; i <= N; i++) { const [a, b] = at((i - 1) / N * Math.PI * 2, 1), [c, d] = at(i / N * Math.PI * 2, 1); run.push(run[i - 1] + Math.hypot(c - a, d - b)); } const even = u => { let i = 0, j = N; while (j - i > 1) { const m = i + j >> 1; run[m] <= u * run[N] ? i = m : j = m; } return (i + (u * run[N] - run[i]) / (run[j] - run[i] || 1)) / N * Math.PI * 2; };
  for (const [f, v, s] of [[1, .8, 1.9], [1.035, .45, 1.6], [1.07, .22, 1.4], [.93, .22, 1.3]]) for (let i = 0; i < 420; i++) put(even(i / 420), f, s, v); for (let i = 0; i < 1500; i++) put(i * 2.39996, Math.sqrt((i + .5) / 1500) * .91, 1.2, .13);
  after = () => { marks = []; }; return { sig: 'poker', all: true, bare: true, pts, html: '<div id="hz"></div>' };
}
return { view, order, key, act, best: () => { const b = store().book?.[0], c = store().cups?.[0]; return [b && b.net > 0 ? `Best night ${signed(b.net)}` : '', c ? `Best finish ${ORD(c.place)}` : ''].filter(Boolean).join('. '); },
  open() { shown = true; const w = wake_; wake_ = null; w?.(); if (G?.over) { G = null; over = null; } }, close() { shown = false; },
  lab: { G: () => G, start, stop: abortAll, set: (s, a) => { speed = s; auto = a; }, bailout: () => { me().chips += BAIL; me().out = false; G.bailouts++; over = null; }, rebuy: () => { G.rebuys++; me().chips = G.M.start; me().out = false; over = null; }, canRebuy, evaluate, describe, FULL, options, legal, picture, BACK, over: () => over, invested, resolved: () => !!humanResolve } };
})();
