'use strict';
const $ = q => document.querySelector(q), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const ico = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`, cap1 = s => s[0].toUpperCase() + s.slice(1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), still = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- what's kept ---------- */
const KEY = 'etude1';
let S = { elo: 0, best: 0, hist: [], games: [], cur: null, next: 0, opt: { mode: 'auto', sound: true, dots: true, foe: 'rubato', haptic: true, talk: true } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.opt) S = { ...S, ...o, opt: { ...S.opt, ...o.opt } } } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } };

/* ---------- rating ---------- */
const RANKS = [['Haiku', 0], ['Sonnet', 800], ['Opus', 1200], ['Fable', 1600], ['Mythos', 2000]];
const rank = e => RANKS.findLast(r => e >= r[1]), above = e => RANKS.find(r => r[1] > e);
// How far through your rank you are
const climb = e => { const a = rank(e)[1], b = above(e)?.[1] ?? 2400, lo = a || 300; return clamp((e - lo) / (b - lo), .02, .98) };
const LOW = RUNGS[0].elo, HIGH = RUNGS.at(-1).elo;
// Rubato bends as the game goes, so it's rated on how strongly it played on average. Steady keeps one strength and takes its rank's name.
const called = g => g.bend === undefined ? rank(g.bot)[0] : 'Rubato', level = g => g.at?.length ? Math.round(g.at.reduce((a, b) => a + b) / g.at.length) : g.bot;
// The opponent sits at your rating and leans the way your last few games went.
const foe = () => { const f = S.hist.slice(-3).reduce((n, h) => n + h.s - .5, 0); return Math.round(clamp(S.elo + f * 50, LOW, HIGH)) };
const K = () => S.hist.length < 6 ? 80 : S.hist.length < 15 ? 48 : 24; // finds you fast, then settles
const gain = (me, bot, s) => Math.round(K() * (s - 1 / (1 + 10 ** ((bot - me) / 400))));

/* ---------- the engine, off the main thread ---------- */
let worker, ask = new Map(), qid = 0;
function boot() {
  try { worker = new Worker('worker.js'); worker.onmessage = ({ data: d }) => { ask.get(d.id)?.(d); ask.delete(d.id) }; worker.onerror = e => { e.preventDefault?.(); worker = null; for (const [, f] of ask) f.again?.(); } } catch { worker = null }
}
// For the trimmings. If a remark or a ripple ever goes wrong, the game carries on without it
const spare = f => { try { return f() } catch (e) { console.warn(e) } };
function engine(q) {
  return new Promise(done => {
    const id = ++qid; const here = () => setTimeout(() => { if (!ask.has(id)) return; const P = play(q.moves), t = q.elo === undefined ? think(P, Math.min(q.ms, 250)) : q.bend === undefined ? reply(P, Math.min(q.elo, 1700)) : rubato(P, Math.min(q.elo, 1400), q.bend); ask.delete(id); done({ bend: t.bend, at: t.at, move: t.move, score: P.side ? -t.score : t.score }) }, 60);
    done.again = here; ask.set(id, done); if (!worker) return here(); worker.postMessage({ ...q, id });
    // A phone can put the engine down while you're in another app. Too long without a word and it's started again, and after that the page thinks for itself
    const wait = (q.ms || 0) + 10000; setTimeout(() => { if (!ask.has(id)) return; worker?.terminate(); boot(); if (!worker) return here(); worker.postMessage({ ...q, id }); setTimeout(here, wait) }, wait);
  });
}
const quit = () => { if (ask.size) { worker?.terminate(); ask.clear(); boot() } };
const play = (ms, fen) => { const P = new Pos(fen); for (const m of ms) P.make(m); return P };

/* ---------- openings ---------- */
let names;
function opening(ms) {
  if (!names) { names = new Map(); for (const l of OPENINGS.split('\n')) { const [n, t] = l.split('|'), P = new Pos(); for (const s of t.split(' ')) P.make(P.find(s)); names.set(P.key(), names.get(P.key()) || n.replace(/'/g, '’')) } }
  const P = new Pos(); let n = ''; for (const m of ms.slice(0, 24)) { P.make(m); n = names.get(P.key()) || n } return n;
}
const book = ms => { // the next move of an opening that starts like this, more often than not one they're fond of
  const P = play(ms), out = [], dear = [], likes = VOICES[called(G)]?.likes; for (const l of OPENINGS.split('\n')) { const [n, k] = l.split('|'), t = k.split(' '); if (t.length <= ms.length || !G.sans.every((s, i) => s === t[i])) continue; out.push(t[ms.length]); if (likes?.test(n)) dear.push(t[ms.length]) }
  const from = dear.length && Math.random() < .65 ? dear : out; return from.length ? P.find(from[Math.random() * from.length | 0]) : 0;
};

/* ---------- sound ---------- */
let ac, hush;
// Made as it's needed. It plays along with your music, obeys the silent switch, and switches itself off between sounds
function sound(f) {
  if (!S.opt.sound) return; try {
    if (!ac) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ac = new (window.AudioContext || webkitAudioContext)() }
    ac.resume(); f(ac, ac.destination, ac.currentTime + .01); clearTimeout(hush); hush = setTimeout(() => ac.suspend(), 5000);
  } catch { }
}
function knock(ac, out, t, f, v) { // a short burst of noise, dulled: card on a table
  const n = ac.sampleRate * .07 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9);
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(out); s.start(t);
}
function tone(ac, out, t, f, v, len, soft = .006) { // one partial, struck and left to fade
  const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
const tap = (f = 900, v = .22) => sound((a, o, t) => knock(a, o, t, f, v * 3));
// Each piece has its own weight, and the board under it is glass
const WEIGHT = [0, 410, 330, 350, 262, 233, 208];
const put = (p, got, v = 1) => sound((a, o, t) => { const f = WEIGHT[p & 7]; if (got) { knock(a, o, t, 2100, .5 * v); t += .038 } knock(a, o, t, 1000, .55 * v); tone(a, o, t, f, .2 * v, .13, .002); tone(a, o, t, f * 2.76, .05 * v, .07, .002); tone(a, o, t, 2637, .018 * v, .16, .002) });
// A soft piano, for the few moments worth a note
const piano = (a, o, t, f, v) => [[1, 1, 1.7], [2, .42, 1.1], [3, .16, .7], [4, .07, .45]].forEach(([k, g, l]) => tone(a, o, t, f * k, v * g, l * (440 / f) ** .3, .008));
const chord = (notes, gap, v) => sound((a, o, t) => notes.forEach((n, i) => piano(a, o, t + gap * i * (1 + i * .08), 293.66 * 2 ** (n / 12), v * (1 - i * .07))));
const ENDS = { 1: () => chord([-12, -5, 0, 4, 7, 12, 16], .1, .13), .5: () => chord([-12, -5, 2], .16, .12), 0: () => chord([0, -4, -9], .24, .11) };

/* ---------- paper ---------- */
function grain() { // fibres among specks, drawn once and tiled
  let s = 37; const next = () => (s = Math.imul(s, 1103515245) + 12345 & 0x7fffffff) >> 8, n = 256, px = new Uint8Array(n * n); for (let i = 0; i < px.length; i++) px[i] = next() % 70;
  for (let k = 0; k < 34; k++) { let x = next() % n, y = next() % n; const a = next() % 628 / 100; for (let j = 5 + next() % 9; j--;) { px[(y + n | 0) % n * n + (x + n | 0) % n] = 120; x += Math.cos(a); y += Math.sin(a) } }
  const make = (c, z) => { const e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < px.length; i++) { d.data.fill(c, i * 4, i * 4 + 3); d.data[i * 4 + 3] = px[i] * z } x.putImageData(d, 0, 0); return `url(${e.toDataURL()})` };
  const dark = S.opt.mode === 'dark' || S.opt.mode === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches, r = document.documentElement.style;
  r.setProperty('--grain', dark ? make(240, .11) : make(20, .13)); r.setProperty('--grainb', make(20, .16));
}
// A box cut with scissors: no corner quite matches another. r is the four corners, clockwise from top left
function cut(w, h, r) {
  const d = Math.min(h * .05, 3), p = [[d, 0], [w, d], [w - d, h], [0, h - d * .6]];
  return p.map((q, i) => { const a = p[(i + 3) % 4], b = p[(i + 1) % 4], n = Math.min(r[i], h / 2, w / 2), on = (o, k) => { const l = Math.hypot(o[0] - q[0], o[1] - q[1]); return [q[0] + (o[0] - q[0]) * k / l, q[1] + (o[1] - q[1]) * k / l].map(v => v.toFixed(1)) }; return `${i ? 'L' : 'M'}${on(a, n)}C${on(a, n * .45)} ${on(b, n * .45)} ${on(b, n)}` }).join('') + 'Z';
}
const loose = c => [c * .85, c * .6, c, c * .7];
// The screen's own corners, clockwise from top left. Folded, iPhone Duo is nearly square at the hinge and very round on the side with the clock. Open, it's round all over.
let shell = [0, 0, 0, 0], hinge = 0;
// Something near a corner of what it's in runs parallel to it: the same curve, less the gap. Along the hinge everything is cut tight
function corners(e, r, host) {
  const b = e.getBoundingClientRect(), o = host ? host.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, R = host ? (host.dataset.r || '0').split(',').map(Number) : shell;
  const x = [b.left - o.left, o.right - b.right], y = [b.top - o.top, o.bottom - b.bottom];
  return r.map((v, i) => { const dx = x[i === 1 || i === 2 ? 1 : 0], dy = y[i > 1 ? 1 : 0], tight = !host && hinge && dx < 20 && (i === 1 || i === 2 ? 1 : -1) === hinge; return tight ? 5 : R[i] > 20 && dx < R[i] * .6 && dy < R[i] * .6 ? Math.max(v, R[i] - (dx + dy) / 2) : v });
}
// Drawn the moment something is put on screen. The observer only catches what changes later, since Safari can skip telling us
const snipOne = e => {
  const w = e.offsetWidth, h = e.offsetHeight, b = e.id === 'board', host = e.closest('.paper'); if (!w || !h) return; const r = corners(e, b ? [9, 9, 9, 9] : loose(Math.min(w, h) * .3), b ? null : host || e), p = cut(w, h, r);
  e.style.setProperty('--cut', `path("${p}")`); if (b) { e.dataset.r = r; e.style.borderRadius = r.map(v => v + 'px').join(' '); e.querySelector('#rim path')?.setAttribute('d', p) }
};
const trim = new ResizeObserver(L => L.forEach(o => snipOne(o.target)));
const snip = root => root.querySelectorAll('.cut').forEach(e => { snipOne(e); trim.observe(e) });
function sheet() {
  document.querySelectorAll('.paper').forEach(c => {
    const w = c.offsetWidth, h = c.offsetHeight; if (!w) return; const r = corners(c, loose(Math.min(26, h * .3))), p = cut(w, h, r); c.dataset.r = r; if (c.id === 'card') document.documentElement.style.setProperty('--ch', h + 'px');
    const s = c.querySelector('.sheet'); s.style.borderRadius = r.map(v => v + 'px').join(' '); s.innerHTML = `<svg><path d="${p}"/></svg>`; c.querySelector('.grain').style.clipPath = `path("${p}")`;
  });
}
// The clay line: how far to the next rank
let at = .5, walk;
const dot = t => { at = t; $('#bar i').style.width = t * 100 + '%' };
function go(t, ms = 700) { cancelAnimationFrame(walk); if (still.matches) return dot(t); const a = at, t0 = performance.now(), f = n => { const k = clamp((n - t0) / ms, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; dot(a + (t - a) * e); if (k < 1) walk = requestAnimationFrame(f) }; walk = requestAnimationFrame(f) }

/* ---------- the game on screen ---------- */
let screen = 'home', G = null, V = 0, pcs = [], sel = -1, drag = null, hint = 0, busy = false, evals = [], seen = {}, confirmFlag = false, pre = null;
const use = p => `<svg viewBox="0 0 100 100" class="${p >> 3 ? 'b' : 'w'}" aria-hidden="true"><use href="#p${p & 7}"/></svg>`;
const xy = s => { const f = s & 7, r = s >> 4; return G.me ? [7 - f, r] : [f, 7 - r] }, place = s => { const [x, y] = xy(s); return `translate(${x * 100}%,${y * 100}%)` };
function load(g, v) { G = { ...g, moves: [...g.moves], ...(g.at ? { at: [...g.at] } : {}) }; name(); V = v ?? G.moves.length; sel = -1; pre = drag = null; hint = 0; evals = g.id ? seen[g.id] ||= [] : []; pcs = [] }
function name() { G.legal = null; const P = new Pos(G.fen); G.sans = G.moves.map(m => { const s = P.san(m); P.make(m); return s }); G.pos = P; G.open = G.fen ? '' : opening(G.moves) }
// Pieces land on the glass and the paper underneath feels it
const middle = s => { const r = $('#board')?.getBoundingClientRect(), [x, y] = xy(s); return r && [r.left + (x + .5) * r.width / 8, r.top + (y + .5) * r.width / 8] };
// A piece you carried is already there. Otherwise it's in the air for a while, longer the further it goes
let carried = false; const flight = (a, b) => still.matches ? 0 : Math.min(380, 215 + Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4))) * 26);
function land(m, p, got, check) {
  const g = G, ms = carried ? 0 : flight(from(m), to(m)) * .82; carried = false;
  setTimeout(() => { if (G !== g) return; put(p, got); if (check) sound((a, o, t) => piano(a, o, t + .05, 880, .06)); const at = middle(to(m)); at && window.marbling?.ripple(...at, got ? 1.7 : 1) }, ms);
}
const live = () => screen === 'play' ? !G.res : screen === 'study' && desk?.state === 'ask';

function start(me) {
  quit(); const m = me ?? S.next; S.next = m ^ 1; S.cur = { id: Date.now(), date: Date.now(), me: m, bot: foe(), moves: [], free: false, ...(S.opt.foe === 'rubato' ? { bend: 0, at: [] } : {}) }; save(); load(S.cur); if (!G.me) spare(greet); show('play'); deal(); setTimeout(turn, still.matches ? 0 : G.me ? 420 : 0);
}
const keep = () => { if (S.cur) { S.cur.moves = [...G.moves]; S.cur.free = G.free; if (G.at) { S.cur.bend = G.bend; S.cur.at = [...G.at] } save() } };
// Each turn has a number. Take a move back and play another quickly, and whatever they were about to answer belongs to a turn that's gone
let turns = 0;
async function turn() {
  const id = ++turns; if (!live()) return; const o = G.pos.over(); if (o) return finish(o);
  if (G.pos.side === G.me) {
    busy = false; G.since = performance.now(); if (!pre) return panel();
    // The premove goes ahead if it's legal now, a moment later so you see what they played. A pawn becomes a queen
    const g = G, q = pre, m = G.pos.legal().find(m => from(m) === q.f && to(m) === q.t && (!promo(m) || promo(m) === 5));
    if (!m) { pre = null; paint(); panel(); return shake(q.f) }
    busy = true; panel(); await new Promise(r => setTimeout(r, 180)); if (turns !== id || G !== g || !live()) return;
    busy = false; if (!pre) return panel(); pre = null; return move(m);
  }
  busy = true; panel(); const g = G, t0 = performance.now(), n = G.moves.length, b = n < 10 && Math.random() < (G.bot < 700 ? .5 : .95) && book(G.moves);
  const a = b ? { move: b } : await engine({ moves: G.moves, elo: G.bot, bend: G.bend }), m = a.move; await new Promise(r => setTimeout(r, Math.max(0, 480 + Math.random() * 350 - (performance.now() - t0))));
  if (turns !== id || G !== g || !live()) return; busy = false; if (a.at) { G.bend = a.bend; G.at.push(Math.round(a.at)) } spare(() => remark(m, a.lead)); move(m);
}
function move(m) {
  if (screen === 'study') return answer(m); if (screen === 'look') return attempt(m);
  // What they say goes up as their piece comes down
  if (G.pos.side === G.me) G.took = performance.now() - G.since; else if (G.after) { const s = G.after; G.after = null; G.moves.push(m); say(s); G.moves.pop() }
  const got = G.pos.b[to(m)] || (G.pos.b[from(m)] & 7) === 1 && (from(m) & 7) !== (to(m) & 7), piece = G.pos.b[from(m)], follow = V === G.moves.length; G.legal = null; G.sans.push(G.pos.san(m)); G.moves.push(m); if (G.pos.side === G.me) confirmFlag = false; G.pos.make(m); if (follow) V = G.moves.length; hint = 0; G.open = opening(G.moves); keep();
  // A piece you've picked up during their move stays in your hand, unless they took it
  if (G.pos.side !== G.me || sel >= 0 && G.pos.b[sel] >> 3 !== G.me || sel >= 0 && !G.pos.b[sel]) { sel = -1; drag = null }
  $('#say').textContent = (G.pos.side === G.me ? 'They play ' : 'You play ') + G.sans.at(-1); feel(got ? 22 : 12); land(m, piece, got, G.pos.check()); paint(); turn();
}
function finish(o) {
  const s = o.w === 2 ? .5 : o.w === G.me ? 1 : 0, was = S.elo; G.res = { s, how: o.how }; G.was = was; G.bot = level(G); busy = confirmFlag = false; sel = -1; drag = null; if (pre) pre = null; spare(farewell); paint();
  if (!G.free) { S.elo = Math.max(100, S.elo + gain(was, G.bot, s)); S.best = Math.max(S.best, S.elo); S.hist.push({ s, e: S.elo }) }
  G.now = S.elo; S.games.unshift({ id: G.id, date: Date.now(), me: G.me, bot: G.bot, moves: G.moves, free: G.free, res: G.res, was, now: S.elo, ...(G.at ? { bend: 0 } : {}) }); S.games.length = Math.min(S.games.length, 300); S.cur = null; save();
  go(climb(was), 0); panel(); setTimeout(() => go(climb(S.elo), 1300), 500); setTimeout(() => G.res && ENDS[s](), 520); setTimeout(readGames, 2600); feel([14, 60, 14, 60, 30]); if (s === 1) { const p = middle(G.pos.king[G.me ^ 1]); setTimeout(() => screen === 'play' && G.res && window.marbling?.bloom(...p), 450) }
}
function back() { quit(); busy = false; pre = null; G.free = true; G.undone = true; G.remark = G.lead = null; G.lead = undefined; let n = G.pos.side === G.me ? 2 : 1; while (n-- && G.moves.length) G.moves.pop(); name(); V = G.moves.length; hint = 0; sel = -1; keep(); tap(); paint(); turn() }
async function help() { if (!live() || busy || G.pos.side !== G.me) return; V = G.moves.length; G.free = G.helped = true; keep(); const g = G, n = G.moves.length; hint = -1; panel(); const r = await engine({ moves: G.moves, ms: 700 }); if (G === g && G.moves.length === n) { hint = r.move; paint(); panel() } }

/* ---------- drawing the board ---------- */
function board() {
  $('#wall').innerHTML = `<div id="board" role="img"><div id="face">${Array.from({ length: 8 }, (_, i) => `<span style="right:4px;top:calc(${i * 12.5}% + 4px)">${G.me ? i + 1 : 8 - i}</span><span style="left:calc(${i * 12.5}% + 3px);top:calc(87.5% + 2px)">${FILES[G.me ? 7 - i : i]}</span>`).join('')}</div><svg id="rim" aria-hidden="true"><path/></svg><div id="marks"></div><div id="men"></div></div>`;
  pcs = []; const b = $('#board'); trim.observe(b); lay(); snipOne(b); spare(gripBoard);
  b.addEventListener('pointerdown', down); b.addEventListener('pointermove', shift); b.addEventListener('pointerup', lift); b.addEventListener('pointercancel', () => { drag = null; paint() }); paint();
}
// Who gets which part of the screen. iPhone Duo keeps its clock and battery in a column down one side, with the buttons hung under them.
// They start at 240, because music in the Dynamic Island pushes the clock down and a page can't tell when it's playing.
function lay() {
  const root = document.documentElement, q = getComputedStyle($('#probe')), [T, R, B, L] = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(q['padding' + k])), W = innerWidth, H = $('#app').offsetHeight;
  const clock = Math.max(L, R) >= 60 && H >= 500, side = W >= 560 && W >= H, P = 8, open = clock && Math.min(W, H) >= 560, col = Math.max(L, R) - 4, pl = clock && L > R ? col : P + (clock ? 0 : L), pr = clock && R >= L ? col : P + (clock ? 0 : R);
  // The same gap all round, so the corners can follow the screen's. What's in the card clears the home bar
  const foot = side ? 12 : 10, eight = n => Math.max(160, Math.floor(n / 8) * 8), wide = W - pl - pr, tall = H - T - foot - P;
  // Standing up, their card goes above the board and yours below. Yours is given room for the longest thing it says, so the board stays put when a game ends, and between them they use all that's left. Looking back, theirs gives up what the graph needs
  const z = eight(side ? Math.min(tall, wide - 12 - (clock ? 190 : 262)) : Math.min(wide, tall - 20 - 48 - 150)), spare = tall - 20 - z, foe0 = Math.min(150, spare - Math.max(clock ? 156 : 150, spare * .58)), foeH = screen === 'look' && !side ? clamp(spare - (clock ? 228 : 284), Math.min(50, foe0), foe0) : foe0, room = spare - foeH;
  hinge = clock && !open ? R > L ? -1 : 1 : 0; shell = open ? [55, 55, 55, 55] : hinge < 0 ? [8, 59, 59, 8] : hinge ? [59, 8, 8, 59] : B >= 20 ? [0, 0, 55, 55] : [0, 0, 0, 0];
  const D = document.body.dataset, was = D.clock; D.lay = side ? 'side' : 'stack'; D.size = side || foeH >= 84 ? 'big' : 'small'; D.moves = side || clock || room >= (screen === 'look' ? 245 : 200) ? 'all' : 'none'; D.clock = clock ? L > R ? 'left' : 'right' : '';
  for (const [k, v] of Object.entries({ z, room, foot, pl, pr, foe: foeH, in: clock ? col + 4 : 0, top: side ? T + (H - T - z) / 2 : T + P, base: side ? (H - T - z) / 2 : foot, took: side ? clock ? 22 : 27 : Math.min(48, foeH - 62, clock ? 48 : room - 120) })) root.style.setProperty('--' + k, v + 'px');
  const b = $('#board'); if (b) { b.style.width = b.style.height = z + 'px'; snipOne(b) }
  if (was !== D.clock && screen !== 'home') panel(); follow(false); sheet(); snip($('#body')); // the safe area can arrive after the page does, so redraw the paper here too
}
// Lifted, carried over and set down. Knights jump
function hop(o) {
  const ms = flight(o.was, o.s), up = (o.p & 7) === 2 ? 30 : 10, r = o.e.style.getPropertyValue('--r'), rest = `rotate(${r}) scale(.94)`; if (!ms) return;
  o.e.style.transitionDuration = `${ms}ms,.2s`; o.e.classList.add('air'); clearTimeout(o.fly); o.fly = setTimeout(() => o.e.classList.remove('air'), ms);
  if (!o.e.classList.contains('fell')) o.e.firstElementChild.animate([{ transform: rest }, { transform: `translateY(-${up}%) rotate(0deg) scale(1.13)`, offset: .42, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: rest }], { duration: ms, easing: 'cubic-bezier(.2,.7,.4,1)' });
}
// Setting up: the pieces come down onto the glass, from the middle out
function deal() {
  if (still.matches) return; for (const o of pcs) { const [x, y] = xy(o.s), wait = Math.abs(x - 3.5) * 34 + (y > 3 ? 90 : 0); o.e.firstElementChild.animate([{ opacity: 0, transform: `translateY(-55%) rotate(0deg) scale(1.3)` }, { opacity: 1, transform: `rotate(${o.e.style.getPropertyValue('--r')}) scale(.94)` }], { duration: 340, delay: wait, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards' }) }
  [0, 90, 170].forEach((t, i) => setTimeout(() => put(4 - i, 0, .35), 190 + t));
}
function paint() {
  $('#pick')?.remove();
  if (screen === 'home' || !$('#board')) return; const P = V === G.moves.length ? G.pos : play(G.moves.slice(0, V), G.fen), men = $('#men'), left = new Map(), old = [...pcs]; G.view = P;
  for (let s = 0; s < 120; s++) if (!(s & 136) && P.b[s]) left.set(s, P.b[s]);
  const kept = [], take = f => { for (const [s, p] of [...left]) { const i = old.findIndex(o => f(o, s, p)); if (i < 0) continue; const o = old.splice(i, 1)[0]; o.was = o.s; o.s = s; kept.push(o); left.delete(s) } };
  const lost = P.check() && !P.legal().length, last = V && G.moves[V - 1], next = G.moves[V];
  take((o, s, p) => o.s === s && o.p === p); if (last) take((o, s, p) => o.p === p && o.s === from(last) && s === to(last)); if (next) take((o, s, p) => o.p === p && o.s === to(next) && s === from(next)); take((o, s, p) => o.p === p);
  // One that's taken stays put until the other lands, which knocks it aside
  for (const o of old) { const hit = last && o.s === to(last) && !pcs.some(q => q.e.classList.contains('drag')), ms = hit ? flight(from(last), to(last)) * .7 : 0, [x, y] = hit ? xy(from(last)) : [0, 0], [u, v] = hit ? xy(o.s) : [0, 0], l = Math.hypot(u - x, v - y) || 1; o.e.style.setProperty('--wait', ms + 'ms'); o.e.style.setProperty('--dx', (u - x) / l * 34 + '%'); o.e.style.setProperty('--dy', (v - y) / l * 34 + '%'); o.e.classList.add('gone'); setTimeout(() => o.e.remove(), ms + 260) }
  for (const [s, p] of left) { const e = document.createElement('div'); e.className = 'at pc'; e.style.setProperty('--r', ((s * 37 % 11) - 5) * .5 + 'deg'); e.innerHTML = use(p); men.append(e); kept.push({ e, p, s }) }
  pcs = kept; for (const o of pcs) { if (drag?.o !== o) { if (o.was !== undefined && o.was !== o.s && !o.e.classList.contains('drag')) hop(o); o.was = o.s; o.e.style.transform = place(o.s); o.e.classList.remove('drag') } o.e.classList.toggle('up1', o.s === sel && drag?.o !== o); o.e.classList.toggle('fell', !!lost && o.p === (6 | P.side << 3)) }
  const sq = (s, c) => `<div class="at ${c}" style="transform:${place(s)}"></div>`; let h = last ? sq(from(last), 'sq old') + sq(to(last), 'sq old') : '';
  if (pre && V === G.moves.length) h += sq(pre.f, 'sq pre') + sq(pre.t, 'sq pre');
  if (P.check()) h += sq(P.king[P.side], 'sq bad'); if (sel >= 0) { h += sq(sel, 'sq'); if (S.opt.dots) h += [...new Set(reach(sel))].map(t => sq(t, 'may' + (P.b[t] ? ' x' : ''))).join('') }
  const tip = screen === 'look' ? evals[V]?.move : hint > 0 && hint; if (tip) h += sq(from(tip), 'sq hint') + sq(to(tip), 'sq hint'); if (screen === 'study' && desk?.clue && desk.state === 'ask') h += sq(from(desk.line[0]), 'sq hint') + (desk.clue > 1 ? sq(to(desk.line[0]), 'sq hint') : ''); $('#marks').innerHTML = h;
  $('#board').setAttribute('aria-label', `Chess board, ${V ? 'after ' + G.sans[V - 1] : 'at the start'}, ${P.side ? 'black' : 'white'} to move`); people(P);
}
function people(P) {
  const n = [0, 1].map(() => [0, 8, 2, 2, 2, 1, 1]); let sum = 0; P.b.forEach((p, s) => { if (p && !(s & 136)) { n[p >> 3][p & 7]--; sum += (p >> 3 ? -1 : 1) * [0, 1, 3, 3, 5, 9, 0][p & 7] } }); if (G.me) sum = -sum;
  // More than two of a kind shows as one and a number
  const took = c => { let h = ''; for (const k of [5, 4, 3, 2, 1]) { const m = n[c ^ 1][k]; for (let i = 0; i < (m > 2 ? 1 : m); i++) h += use((c ^ 1) << 3 | k).replace('class="', `class="${i ? '' : 'n '}`); if (m > 2) h += `<small>${m}</small>` } const d = c === G.me ? sum : -sum; return h || d > 0 ? `<span class="took">${h}${d > 0 ? `<i>+${d}</i>` : ''}</span>` : '' };
  const mine = P.side === G.me, on = !G.res && !P.over(); $('#them').classList.toggle('on', on && !mine); $('#us').classList.toggle('on', on && mine); $('#them').ariaLabel = on && !mine ? 'Their move' : null; $('#us').ariaLabel = on && mine ? 'Your move' : null; const r = screen === 'play' && G.remark && V === G.moves.length && G.moves.length - G.remark.n < 2 ? G.remark : 0; $('#them').classList.toggle('says', !!r); $('#them').innerHTML = `<b>${called(G)}</b><q class="said${r && performance.now() - r.t < 500 ? ' new' : ''}">${r ? esc(r.s) : ''}</q><span class="elo">${G.res && G.at?.length ? '<small>played at</small> ' : ''}${G.bot}</span>${took(G.me ^ 1)}`; if (screen === 'study' && desk) { const [a, b] = who(desk.q); $('#them').classList.add('says'); $('#them').classList.remove('on'); $('#them').innerHTML = `<b>${a}</b><q class="said">${esc(b)}</q>${desk.list.length > 1 ? `<span class="elo">${desk.i + 1} of ${desk.list.length}</span>` : ''}`; $('#us').innerHTML = `<b>You</b>${G.fen ? '' : took(G.me)}`; return sheet() }
  $('#us').innerHTML = `<b>You</b><span class="elo">${G.free && !G.res ? 'Not rated' : G.res ? G.was : S.elo}</span>${took(G.me)}`; sheet();
}

/* ---------- touching the board ---------- */
const can = s => screen === 'look' ? (G.view.mine ||= G.view.legal()).filter(m => from(m) === s) : live() && !busy && V === G.moves.length && G.pos.side === G.me ? (G.legal ||= G.pos.legal()).filter(m => from(m) === s) : [];
// While they think you can line up one move. Anything the piece could ever do counts, since the board is about to change
const waiting = () => live() && V === G.moves.length && G.pos.side !== G.me;
function reach(s) {
  if (!waiting()) return can(s).map(to); const p = G.pos.b[s], k = p & 7, out = [], add = t => !(t & 136) && out.push(t); if (!p || p >> 3 !== G.me) return out;
  if (k === 1) { const d = G.me ? -16 : 16; add(s + d); add(s + d - 1); add(s + d + 1); if (s >> 4 === (G.me ? 6 : 1)) add(s + 2 * d) }
  else for (const o of DIRS[k]) for (let t = s + o; !(t & 136); t += o) { out.push(t); if (k === 2 || k === 6) break }
  if (k === 6 && s === G.me * 112 + 4) { const c = G.pos.castle >> G.me * 2; if (c & 1) out.push(s + 2); if (c & 2) out.push(s - 2) }
  return out;
}
function shake(s) { const n = pcs.find(o => o.s === s)?.e; if (!n) return; n.classList.remove('no'); n.offsetWidth; n.classList.add('no') }
const spot = e => { const r = $('#board').getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : G.me ? y * 16 + 7 - x : (7 - y) * 16 + x };
function down(e) {
  const free = screen === 'look'; if (!e.isPrimary || e.target.closest('#pick') || !free && !live()) return; felt = carried = false; const s = spot(e); if (!free && V !== G.moves.length) { V = G.moves.length; paint(); return panel() }
  if (sel >= 0 && s !== sel && aim(sel, s)) return; pre = null;
  const P = free ? G.view : G.pos, us = free ? P.side : G.me, p = s >= 0 && P.b[s]; if (!p || p >> 3 !== us || !reach(s).length) { sel = -1; paint(); if (p && p >> 3 === us && !busy) shake(s); return }
  drag = { o: pcs.find(o => o.s === s), s, x: e.clientX, y: e.clientY, on: false, again: sel === s }; sel = s; $('#board').setPointerCapture(e.pointerId); feel(6); paint();
}
function shift(e) {
  if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.on = true; const r = $('#board').getBoundingClientRect(), z = r.width / 8;
  drag.o.e.classList.add('drag'); drag.o.e.classList.remove('up1'); drag.o.e.style.transform = `translate(${e.clientX - r.left - z / 2}px,${e.clientY - r.top - z / 2}px)`;
  const t = spot(e), ok = t >= 0 && reach(drag.s).includes(t); let o = $('#board .over'); if (!ok) return o?.remove(); if (!o) { o = document.createElement('div'); o.className = 'at over'; $('#marks').append(o) } if (o.dataset.s !== '' + t) { o.dataset.s = t; feel(5) } o.style.transform = place(t);
}
function lift(e) { if (!drag) return; const d = drag, s = spot(e); drag = null; if (d.on) { carried = true; if (s === d.s || !aim(d.s, s)) paint() } else { if (d.again) sel = -1; paint() } }
function aim(a, b) {
  if (waiting()) { if (!reach(a).includes(b)) return false; pre = { f: a, t: b }; sel = -1; carried = false; feel(8); tap(700, .12); paint(); $('#say').textContent = `Premove ${sqName(a)} to ${sqName(b)}`; return true }
  const L = can(a).filter(m => to(m) === b); if (!L.length) return false; if (L.length === 1) { move(L[0]); return true }
  const e = document.createElement('div'); e.id = 'pick'; e.innerHTML = `<div class="cut">${L.map(m => `<button class="cut" data-m="${m}" aria-label="${['', '', 'Knight', 'Bishop', 'Rook', 'Queen'][promo(m)]}">${use(b >> 4 ? promo(m) : 8 | promo(m))}</button>`).join('')}</div>`;
  // The tap that opened this ends on top of it, so only listen once a new one begins
  let mine = false; const v0 = V; e.onpointerdown = () => mine = true;
  e.onclick = v => { if (!mine && v.detail) return; const b = v.target.closest('button'), g = G; pressed(() => { e.remove(); if (G !== g || V !== v0 || screen !== 'look' && !live()) return; b ? move(+b.dataset.m) : (sel = -1, paint()) }) }; $('#board').append(e); snip(e); return true;
}

/* ---------- the card ---------- */
const btn = (a, t, c = 'alt') => `<button class="cut ${c}" data-a="${a}">${t}</button>`, rnd1 = (a, i, l, off) => `<button class="round" data-a="${a}" aria-label="${l}" ${off ? 'disabled' : ''}>${ico(i)}</button>`;
const list = () => G.sans.length ? `<div class="moves">${G.sans.map((s, i) => `<button data-a="to" data-n="${i + 1}" class="${V === i + 1 ? 'on' : ''}${screen === 'look' && slip(i + 1) ? ' slip' : ''}">${i % 2 ? '' : `<small>${i / 2 + 1}</small>`}${s}</button>`).join('')}</div>` : '';
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const how = r => r.how === 'resigning' ? r.s ? 'They resigned' : 'You resigned' : r.s === .5 ? 'Drawn by ' + r.how : (r.s ? 'Won by ' : 'Lost to ') + r.how;
function chart() {
  const h = S.hist.slice(-40).map(o => o.e); if (h.length < 2) return ''; const a = Math.min(...h) - 10, b = Math.max(...h) + 10, p = h.map((e, i) => [4 + i / (h.length - 1) * 292, 58 - (e - a) / (b - a) * 52]);
  return `<svg class="chart" viewBox="0 0 300 64" preserveAspectRatio="none" role="img" aria-label="Your rating over ${h.length} games, from ${h[0]} to ${h.at(-1)}"><line x1="0" x2="300" y1="63" y2="63"/><path vector-effect="non-scaling-stroke" d="M${p.join('L')}"/></svg>`;
}
// Keep the move you're on in view, and again when the list changes shape
function follow(glide, sc) {
  const m = $('.moves'), on = m?.querySelector('.on'); if (!m) return; (m.onscroll = () => m.classList.toggle('cut', m.scrollTop > 4))(); if (!on) return; if (sc != null) m.scrollLeft = sc;
  m.scrollTo({ left: on.offsetLeft - m.offsetLeft - m.clientWidth / 2, top: on.offsetTop - m.offsetTop - 60, behavior: glide && !still.matches ? 'smooth' : 'instant' });
}
// Looking back: who's better on this move, and what was best
const edge = (n, g = G, ev = evals) => { const v = ev[n]; if (v) return clamp(1 / (1 + 10 ** ((g.me ? v.score : -v.score) / 400)), .03, .97); const o = n === g.moves.length && g.pos.over(); return o ? o.w === 2 ? .5 : o.w === g.me ? .97 : .03 : null };
// What if: from any point in a finished game you can pick up a piece, either side's, and try something else. The game itself is kept here, untouched
let was0 = null;
function attempt(m) {
  if (m === G.moves[V]) { V++; sel = -1; carried = false; tap(700, .12); return weigh() } // what was played, so nothing's different yet
  if (was0 && V === was0.v && m === was0.g.moves[V]) { rejoin(); V++; tap(700, .12); return weigh() }
  const P = G.view, p = P.b[from(m)], got = P.b[to(m)] || extra(m) === 2; if (!was0) was0 = { g: G, v: V, evals }; else was0.v = Math.min(was0.v, V);
  G = { ...G, moves: [...G.moves.slice(0, V), m] }; evals = evals.slice(0, V + 1); name(); V = G.moves.length; confirmFlag = false; feel(12); land(m, p, got, G.pos.check()); $('#say').textContent = G.sans.at(-1); weigh();
}
function rejoin() { if (!was0) return; G = was0.g; V = was0.v; evals = was0.evals; was0 = null; drag = null }
// How the first move you tried compares with the one in the game
function versus() {
  if (!was0 || V !== was0.v + 1) return ''; const { g, v } = was0, m = g.moves[v]; if (m === undefined) return '';
  const val = (h, ev) => { const e = ev[v + 1]; if (e) return clamp(e.score, -1200, 1200); const o = v + 1 === h.moves.length && h.pos.over(); return o ? o.w === 2 ? 0 : o.w ? -1200 : 1200 : null }, a = val(G, evals), b = val(g, was0.evals); if (a === null || b === null) return '';
  const d = (a - b) * (v % 2 ? -1 : 1); return `${d >= 60 ? 'Better than' : d <= -60 ? 'Not as good as' : 'About as good as'} ${g.sans[v]}, which ${v % 2 === g.me ? 'you' : 'they'} played`;
}
function verdict() {
  const v = evals[V], P = G.view || G.pos, o = P.over(); let t = 'Looking', c = v?.score; if (c !== undefined) { const m = G.me ? -c : c, who = m > 0 ? 'You’re' : 'They’re'; t = Math.abs(c) > 29000 ? `${m > 0 ? 'You mate' : 'They mate'} in ${Math.ceil((30000 - Math.abs(c)) / 2)}` : Math.abs(m) < 40 ? 'Even' : `${who} ${Math.abs(m) > 500 ? 'winning' : Math.abs(m) > 150 ? 'better' : 'a touch better'}` }
  if (o) t = !was0 ? how(G.res) : o.w === 2 ? cap1(o.how) : o.w === G.me ? 'Checkmate, to you' : 'Checkmate, to them';
  return `<div class="turn"><h2>${t}</h2>${o ? '' : `<span class="sub">${V ? 'Move ' + Math.ceil(V / 2) : 'Start'}</span>`}</div><p class="sub ${confirmFlag ? 'up' : ''}">${confirmFlag ? 'Tap the bin again to take this one down' : versus() || (o ? esc(G.open || 'Untitled') : slip(V) ? `A slip. ${play(G.moves.slice(0, V - 1)).san(evals[V - 1].move)} was better` : v?.move ? `Best here is ${P.san(v.move)}${G.sans[V] ? G.sans[V] === P.san(v.move) ? ', and it was played' : `, ${P.side === G.me ? 'you' : 'they'} ${was0 && V >= was0.v ? 'tried' : 'played'} ${G.sans[V]}` : ''}` : '&nbsp;')}</p>`;
}
// The whole game as a tide line. Above the middle it's yours, below it's theirs. It fills in as the engine reads
function tide() {
  const N = Math.max(G.moves.length, was0?.g.moves.length || 0) || 1, x = n => n / N * 100, y = e => (1 - e) * 100, runs = []; let run, h = '', dots = '';
  for (let n = 0; n <= G.moves.length; n++) { const e = edge(n); if (e === null) { run = null; continue } run || runs.push(run = []); run.push([x(n), y(e)]); if (slip(n)) dots += `<i class="slid" style="left:${x(n)}%;top:${y(e)}%"></i>` }
  // While you try something, the game as it went stays behind it, faint
  if (was0) { const { g, v, evals: ev } = was0; let d = ''; for (let n = v; n <= g.moves.length; n++) { const e = edge(n, g, ev); if (e !== null) d += (d ? 'L' : 'M') + `${x(n).toFixed(2)} ${y(e).toFixed(2)}` } if (d) h += `<path class="went" vector-effect="non-scaling-stroke" d="${d}"/>` }
  for (const p of runs) { const l = p.map(q => q.map(k => k.toFixed(2)).join(' ')).join('L'); h += `<path class="fill" d="M${p[0][0].toFixed(2)} 50L${l}L${p.at(-1)[0].toFixed(2)} 50Z"/><path class="run" vector-effect="non-scaling-stroke" d="M${l}"/>` }
  const e = edge(V), full = Math.ceil(N / 2), gap = [5, 10, 20, 50].find(g => full / g <= 6) || 100; let marks = ''; for (let k = gap; k * 2 - 1 < N * .96; k += gap) marks += `<small style="left:${x(k * 2 - 1)}%">${k}</small>`;
  return `<div class="sea" role="img" aria-label="Who was ahead, move by move. Above the middle is you, below is them"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="tidal" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset=".5" class="mine"/><stop offset=".5" class="theirs"/></linearGradient></defs>${h}<line x1="0" x2="100" y1="50" y2="50" vector-effect="non-scaling-stroke"/></svg><b>You</b><b>Them</b>${dots}<i class="now" style="left:${x(V)}%"></i>${e === null ? '' : `<i class="here" style="left:${x(V)}%;top:${y(e)}%"></i>`}</div><div class="nums" aria-hidden="true">${marks}</div>`;
}
// Slide along it to go through the game. The engine waits until you let go
let tiding = false;
function surf(e) {
  const r = $('.sea')?.getBoundingClientRect(); if (!r) return; const n = clamp(Math.round((e.clientX - r.left) / r.width * G.moves.length), 0, G.moves.length); if (n === V) return;
  V = n; feel(5); paint(); $('#body .top').innerHTML = verdict(); $('.tide').innerHTML = tide(); document.querySelectorAll('.moves button').forEach(b => b.classList.toggle('on', +b.dataset.n === V)); follow(false);
}
$('#body').addEventListener('pointerdown', e => { if (screen !== 'look' || !e.isPrimary || !e.target.closest('.tide')) return; tiding = true; confirmFlag = false; sel = -1; if (was0) { rejoin(); paint(); panel() } quit(); $('#body').setPointerCapture(e.pointerId); surf(e) });
$('#body').addEventListener('pointermove', e => tiding && surf(e));
['pointerup', 'pointercancel'].forEach(k => $('#body').addEventListener(k, () => { if (!tiding) return; tiding = false; if (screen === 'look') weigh() }));
// The slips in the game that just ended, still to be put right
const fresh = () => allSlips().filter(x => x.g.id === G.id && isDue(x));
function panel() {
  const b = $('#body'), was = b.dataset.s, k = screen + (screen === 'play' && G.res ? 'end' : '') + (S.elo ? '' : '0'); let h;
  if (screen === 'home') {
    if (!S.elo) h = `<h2>How well do you play?</h2><p class="sub">Just a starting point. Your opponent, Rubato, bends to how you play.</p><div class="acts">${btn('first" data-n="500', 'New', 'go')}${btn('first" data-n="900', 'Casual', 'go')}${btn('first" data-n="1400', 'Strong', 'go')}</div>`;
    else { const u = above(S.elo), w = S.hist.filter(o => o.s === 1).length, d = S.hist.filter(o => o.s === .5).length, n = S.hist.length;
      h = `<div class="line"><div class="g"><p class="sub">${rank(S.elo)[0]}${n < 6 ? ', still placing you' : ''}</p><p class="big">${S.elo}</p></div>${rnd1('hang', 'frame', 'Collection', !S.games.length)}${rnd1('set', 'gear', 'Settings')}</div><p class="sub" style="margin-top:6px">${u ? `${u[1] - S.elo} to ${u[0]}` : 'The top rank'}${n ? `. ${w} won, ${d} drawn, ${n - w - d} lost` : ''}</p>${chart()}<div class="acts"><button class="cut alt" data-a="study">Study${owed().length ? '<i class="dot"></i>' : ''}</button>${S.cur ? btn('resume', 'Carry on', 'go') : btn('new', 'Play', 'go')}</div>` }
    go(S.elo ? climb(S.elo) : .5);
  } else if (screen === 'study') h = lectern();
  else if (screen === 'look') {
    h = `<div class="top">${verdict()}</div><div class="tide">${tide()}</div>${list()}<div class="acts${was0 ? ' trying' : ''}">${rnd1('shut', 'home', 'Close')}${rnd1('step" data-n="-1', 'left', 'Back a move', !V)}${rnd1('step" data-n="1', 'right', 'On a move', V >= G.moves.length)}${was0 ? rnd1('best', 'hint', 'Play the best move', !evals[V]?.move) + btn('rejoin', 'Back to game', 'go') : `<span></span>${rnd1('pgn', 'copy', 'Copy the game')}${rnd1('drop', 'bin', confirmFlag ? 'Tap again to delete' : 'Delete')}`}</div>`;
  } else if (G.res) {
    const slips = fresh().length, d = G.now - G.was, up = rank(G.now)[1] > rank(G.was)[1];
    h = `<div class="end"><div><h2>${up ? `You’re ${rank(G.now)[0]} now` : how(G.res)}</h2><p class="sub">${esc(G.open || 'Untitled')}, ${slips ? `<button class="mend up" data-a="mend">${slips} to study${ico('right')}</button>` : many(Math.ceil(G.moves.length / 2), 'move')}</p></div><div><p class="big">${G.now}</p><p class="sub ${d > 0 && !G.free ? 'up' : ''}">${G.free ? 'Not rated' : d > 0 ? 'Up ' + d : d < 0 ? 'Down ' + -d : 'No change'}</p></div></div><div class="acts">${rnd1('shut', 'home', 'Home')}${btn('look', 'Look back')}${btn('new', 'Again', 'go')}</div>`;
  } else {
    // While you play the card is only the two of you. The board shows the rest: a clay dot for whose move it is, red for check, a ring for a hint
    const h2 = confirmFlag ? 'Give this one up?' : V !== G.moves.length ? 'Looking back' : '';
    // Opened out there's a column to fill, so the opening and the moves go there
    h = `${h2 ? `<h2>${h2}</h2>` : `<h2 class="roomy">${esc(G.open || (G.me ? 'You have black' : 'You have white'))}</h2>`}${confirmFlag ? '' : `<div class="roomy">${list()}</div>`}<div class="acts">${confirmFlag ? btn('no', 'Play on', 'go') + btn('yes', 'Resign') : rnd1('shut', 'home', 'Home') + '<span></span>' + rnd1('hint', 'hint', G.free ? 'Hint' : 'Hint, makes the game unrated', hint === -1) + rnd1('undo', 'back', G.free ? 'Take back' : 'Take back, makes the game unrated', G.moves.length < 1 + G.me) + rnd1('flag', 'flag', 'Resign', G.moves.length < 2)}</div>`;
  }
  document.body.classList.toggle('done', screen === 'play' && !!G.res); document.body.classList.toggle('won', screen === 'play' && G.res?.s === 1); document.body.classList.toggle('asking', screen === 'play' && confirmFlag); $('#bar').hidden = screen === 'home' && !S.elo;
  const sc = $('.moves')?.scrollLeft || 0; b.innerHTML = h; b.dataset.s = k; if (was !== k) { b.classList.remove('in'); b.offsetWidth; b.classList.add('in') } sheet(); snip(b);
  $('#rail').replaceChildren(...screen !== 'home' && document.body.dataset.clock ? b.querySelectorAll('.round') : []);
  follow(true, sc);
}
// Moves of yours that gave away more than a pawn and a half, while there was still a game to lose
function slip(n) {
  const a = evals[n - 1], b = evals[n]; if (!a?.move || !b || (n - 1) % 2 !== G.me || a.move === G.moves[n - 1]) return false;
  const me = v => clamp(G.me ? -v.score : v.score, -900, 900); return me(a) > -600 && me(a) - me(b) >= 150;
}
async function weigh() { // what the engine makes of the move on screen
  sel = -1; drag = null; paint(); panel(); const g = G, v = V; quit(); if (evals[v] && !evals[v].quick || play(G.moves.slice(0, v)).over()) return sweep(); await new Promise(r => setTimeout(r, 160)); if (G !== g || V !== v || screen !== 'look') return;
  const r = await engine({ moves: G.moves.slice(0, v), ms: 600 }); if (G === g) { evals[v] = r; if (V === v && screen === 'look') { if (!$('#pick')) paint(); panel(); sweep() } }
}
// With nothing else to do, it reads through the rest of the game
async function sweep() {
  const g = G, v = V;
  if (was0) { // the move it's being compared with gets a proper look first, then the rest of the game as it went
    const w = was0, all = w.g.moves.map((_, n) => n + 1), first = v === w.v + 1 ? v : -1; for (const n of [first, 0, ...all]) {
      if (n < 0 || n > w.g.moves.length || w.evals[n] && !(n === first && w.evals[n].quick) || play(w.g.moves.slice(0, n)).over()) continue;
      const r = await engine({ moves: w.g.moves.slice(0, n), ms: n === first ? 600 : 110 }); if (G !== g || V !== v || screen !== 'look') return;
      w.evals[n] = n === first ? r : { ...r, quick: true }; if (n <= w.v) evals[n] = w.evals[n]; const t = $('.tide'); if (t) t.innerHTML = tide(); if (n === first) $('#body .top').innerHTML = verdict();
    } return;
  }
  for (let n = 0; n <= g.moves.length; n++) {
    if (evals[n] || play(g.moves.slice(0, n)).over()) continue; const r = await engine({ moves: g.moves.slice(0, n), ms: 110 }); if (G !== g || V !== v || screen !== 'look') return;
    evals[n] = { ...r, quick: true }; [n, n + 1].forEach(k => k && $(`.moves [data-n="${k}"]`)?.classList.toggle('slip', slip(k))); const w = $('.tide'); if (w) w.innerHTML = tide();
  }
}

/* ---------- screens ---------- */
// The poster's table: a chessboard seen from its edge, every tile cut by hand
function floor() {
  let h = '<path id="floor" d="M-400 289H800V900H-400Z" fill="var(--s)"/>'; const X = (c, y) => 200 + c * (30 + (y - 290) * .62), Y = [289, 308, 336, 378, 442, 540, 690, 900];
  for (let r = 0; r < 7; r++) for (let c = -9; c < 9; c++) if ((r + c) % 2) h += `<path d="M${X(c, Y[r])} ${Y[r]} ${X(c + 1, Y[r])} ${Y[r]} ${X(c + 1, Y[r + 1])} ${Y[r + 1]} ${X(c, Y[r + 1])} ${Y[r + 1] + .6}Z" fill="var(--l)"/>`;
  return h;
}
function show(s) {
  screen = s; confirmFlag = false; was0 = null; if (!(s === 'play' && G.res)) spare(() => window.marbling?.clear()); document.body.className = s === 'home' ? 'home' : s === 'play' ? 'live' : s === 'study' ? 'look study' : 'look';
  if (s === 'home') $('#wall').innerHTML = `<div id="poster"><svg class="art" viewBox="50 150 290 230" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${floor()}<g class="b" transform="translate(76 152) rotate(-2 90 90) scale(1.9)"><use href="#p6" width="100" height="100"/></g><g class="clay" transform="translate(236 252) rotate(4 40 40) scale(.8)"><use href="#p1" width="100" height="100"/></g></svg><i style="position:absolute;inset:0;background:var(--grain) 0 0/85px"></i><div><h1>Étude</h1><p>Chess that keeps up with you</p><button id="ver" data-a="news">Version ${LOG[0][0]}. ${LOG[0][1]}${ico('right')}</button></div></div>`;
  else board(); panel(); sheet();
}
const day = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
function mini(g) { const P = play(g.moves); let h = ''; P.b.forEach((p, s) => { if (s & 136) return; let x = s & 7, y = 7 - (s >> 4); if (g.me) { x = 7 - x; y = 7 - y } h += `<rect x="${x * 10}" y="${y * 10}" width="10.05" height="10.05" fill="var(--${(x + y) % 2 ? 'shade' : 'lit'})"/>`; if (p) h += `<use href="#p${p & 7}" class="${p >> 3 ? 'b' : 'w'}" x="${x * 10}" y="${y * 10}" width="10" height="10"/>` }); return `<svg viewBox="0 0 80 80" width="100%" style="display:block" aria-hidden="true">${h}</svg>` }
let hung = 12;
function hang() {
  const o = $('#over'); o.hidden = false; o.innerHTML = `<div><div class="line"><h1>Collection</h1>${rnd1('close', 'home', 'Close')}</div><div class="hang">${S.games.slice(0, hung).map((g, i) => `<button class="work" data-a="see" data-n="${g.id}"><span class="mini" style="--r:${[-.7, .5, -.3, .9][i % 4]}deg">${mini(g)}</span><b>${esc(opening(g.moves) || 'Untitled')}</b><em>Paper, ${many(Math.ceil(g.moves.length / 2), 'move')}</em><small>${how(g.res)}</small><small>${day(g.date)}, ${g.free ? 'not rated' : g.now === g.was ? `still ${g.now}` : `${g.now > g.was ? 'up' : 'down'} ${Math.abs(g.now - g.was)} to ${g.now}`}</small></button>`).join('')}</div>${S.games.length > hung ? `<div class="acts">${btn('more', 'Show more')}</div>` : ''}</div>`; snip(o);
}
function news() {
  const o = $('#over'); o.hidden = false; o.scrollTop = 0; o.innerHTML = `<div style="max-width:560px"><div class="line"><h1>What’s new</h1>${rnd1('close', 'home', 'Close')}</div><div class="log">${LOG.map(([v, n, l]) => `<section><small>Version ${v}</small><h2>${n}</h2><ul>${l.map(t => `<li>${t}</li>`).join('')}</ul></section>`).join('')}</div></div>`;
}
let wipe = false;
function settings() {
  const o = $('#over'), t = (k, a, b) => `<button class="row ${S.opt[k] ? 'on' : ''}" data-a="flip" data-n="${k}" role="switch" aria-checked="${S.opt[k]}"><span class="g">${a}<small>${b}</small></span><i class="sw"></i></button>`; o.hidden = false;
  o.innerHTML = `<div style="max-width:560px"><div class="line"><h1>Settings</h1>${rnd1('close', 'home', 'Close')}</div><div class="rows"><div class="row"><span class="g">Paper</span><span class="seg">${[['auto', 'Auto'], ['light', 'Day'], ['dark', 'Night']].map(([k, n]) => `<button class="cut ${S.opt.mode === k ? 'on' : ''}" data-a="mode" data-n="${k}">${n}</button>`).join('')}</span></div><div class="row"><span class="g">Opponent<small>${S.opt.foe === 'rubato' ? 'Eases off when you struggle, pushes when you lead' : `One strength all game. You’d meet ${rank(foe())[0]}, ${VOICES[rank(foe())[0]].trait}`}${S.cur && (S.opt.foe === 'rubato') === (S.cur.bend === undefined) ? '. Starts with your next game' : ''}</small></span><span class="seg">${[['rubato', 'Rubato'], ['steady', 'Steady']].map(([k, n]) => `<button class="cut ${S.opt.foe === k ? 'on' : ''}" data-a="foe" data-n="${k}">${n}</button>`).join('')}</span></div>${t('dots', 'Show where a piece can go', 'Dots on the board')}${t('sound', 'Sound', 'Pieces on glass, and a chord at the end')}${t('talk', 'Remarks', 'Your opponent has the odd word to say')}${feels ? t('haptic', 'Haptics', ios ? 'A tap for what your finger does' : 'A tap for every move') : ''}<button class="row" data-a="news"><span class="g">What’s new<small>Version ${LOG[0][0]}. ${LOG[0][1]}</small></span>${ico('right')}</button><button class="row" data-a="wipe"><span class="g" style="color:var(--stop)">${wipe ? 'Tap again to erase everything' : 'Start over'}<small>Your rating and the whole collection</small></span></button></div><p class="sub" style="margin-top:20px">The ranks borrow Claude’s model names. Your opponent is a small chess engine inside the app, not Claude, so it works offline. Its rating was set by playing it against Stockfish, so take your number as a good estimate, not an official one.</p></div>`; snip(o);
}
async function copy(t) { try { await navigator.clipboard.writeText(t); $('#body p.sub').textContent = 'Copied. Paste it into any chess site' } catch { $('#body p.sub').textContent = 'Couldn’t copy it here' } }
const A = {
  first(n) { S.elo = S.best = +n; save(); start(0) }, new() { start() }, resume() { load(S.cur); show('play'); turn() }, set() { wipe = false; settings() }, news, hang() { hung = 12; hang() }, more() { hung += 24; hang() }, close() { $('#over').hidden = true },
  study() { studies(); readGames() }, begin, slip(id) { const x = allSlips().find(x => x.id === id); x && sit([x]) }, idea(k) { const n = IDEAS[k].map((_, i) => i), u = n.filter(i => !(notes().ideas[k] || []).includes(i)); sit((u.length ? u : n).slice(0, 5).map(i => lesson(k, i))) }, mend() { const L = fresh(); L.length && sit(L) }, clue, reveal, retry, next,
  shut() { if (screen === 'study') { desk = null; rest(); quit(); show('home'); return studies() } if (screen === 'look') quit(); else if (!G.res) { quit(); busy = false; keep() } show('home') },
  to(n) { V = +n; sel = -1; screen === 'look' ? weigh() : (paint(), panel()) }, step(n) { V = clamp(V + +n, 0, G.moves.length); tap(700, .12); weigh() },
  rejoin() { rejoin(); weigh() }, best() { const m = evals[V]?.move; m && attempt(m) },
  hint: help, undo: back, flag() { confirmFlag = true; pre = null; paint(); panel() }, no() { confirmFlag = false; panel() }, yes() { quit(); finish({ w: G.me ^ 1, how: 'resigning' }) },
  look() { const g = G; load(g, g.moves.length); show('look'); weigh() }, see(n) { const g = S.games.find(g => g.id === +n); $('#over').hidden = true; load(g, 0); show('look'); weigh() },
  pgn() { let t = ''; G.sans.forEach((s, i) => t += (i % 2 ? '' : i / 2 + 1 + '. ') + s + ' '); const r = G.res.s === .5 ? '1/2-1/2' : (G.res.s === 1) === !G.me ? '1-0' : '0-1', n = [`Étude ${G.bot}`, 'Me']; copy(`[White "${n[G.me ^ 1]}"]\n[Black "${n[G.me]}"]\n[Result "${r}"]\n\n${t}${r}`) },
  drop() { if (!confirmFlag) { confirmFlag = true; return panel() } S.games = S.games.filter(g => g.id !== G.id); save(); show('home'); S.games.length && hang() },
  flip(k) { S.opt[k] = !S.opt[k]; save(); settings(); tap(); paint(); if (k === 'haptic') { if (ios) cover(); gripBoard() } }, foe(k) { S.opt.foe = k; save(); tap(); settings() }, mode(k) { S.opt.mode = k; save(); paper(); settings() },
  wipe() { if (!wipe) { wipe = true; return settings() } S = { ...S, elo: 0, best: 0, hist: [], games: [], cur: null, next: 0, study: undefined }; save(); $('#over').hidden = true; show('home') },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const run = () => A[b.dataset.a](b.dataset.n); b.dataset.a === 'pgn' ? run() : pressed(run) });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#over').hidden) return A.close(); if (screen === 'home' || screen === 'study' || !$('#over').hidden) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { V = clamp(V + d, 0, G.moves.length); screen === 'look' ? weigh() : (paint(), panel()) } });
function paper() { document.documentElement.dataset.mode = S.opt.mode; grain(); const c = getComputedStyle(document.body).backgroundColor; document.querySelectorAll('meta[name=theme-color]').forEach(m => m.content = c) }
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paper);
function shape() { document.documentElement.classList.toggle('short', matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches && $('#probe').offsetHeight - $('#app').offsetHeight > 20); lay() }
// Next frame, so changing the layout here can't set the same observer off again
const papers = new ResizeObserver(() => requestAnimationFrame(sheet)); document.querySelectorAll('.paper').forEach(e => papers.observe(e)); const fits = new ResizeObserver(() => requestAnimationFrame(shape)); fits.observe($('#app')); fits.observe($('#probe'), { box: 'border-box' }); addEventListener('resize', shape); addEventListener('scroll', () => scrollY && scrollTo(0, 0));
boot(); paper(); show('home'); shape();
// On its own site it's an app that works offline. Inside Claude there's nothing to install.
// Asks for your rating and games to be kept when space runs low
if (matchMedia('(display-mode:standalone)').matches) navigator.storage?.persist?.().catch(() => { });
if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) {
  const sw = navigator.serviceWorker; let ready = false, asked = Date.now(); sw.register('sw.js').catch(() => { });
  // A new version is waiting. It takes over on the title screen, never over a game, and otherwise the next time the app opens
  const renew = () => { if (!ready || screen !== 'home' || !$('#over').hidden) return; try { if (Date.now() - sessionStorage.renewed < 6e5) return; sessionStorage.renewed = Date.now() } catch { return } location.reload() };
  sw.addEventListener('message', e => { if (e.data === 'new') { ready = true; renew() } });
  // A phone can keep the app open for days, so look again when you come back to it, once an hour at most
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; renew(); if (Date.now() - asked > 36e5) { asked = Date.now(); sw.controller?.postMessage('check') } });
}
