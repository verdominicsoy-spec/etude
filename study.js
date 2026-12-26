'use strict';
// Study: your own mistakes, given back to you to put right, with a few ideas worth knowing in between.
const NOTE = { // name and what to look for. The positions are in lessons.js
  free: ['Free pieces', 'Something has nobody guarding it. Find it.'], fork: ['Forks', 'One piece, two targets. They can only save one.'], pin: ['Pins', 'Freeze a piece in front of a better one.'],
  skewer: ['Skewers', 'Hit the big one. Take what’s behind it.'], open: ['Discoveries', 'Step aside, and let the piece behind do the work.'], mate1: ['Mate in one', 'Look at every check. One of them ends it.'],
  back: ['Back rank', 'A king behind its own pawns has nowhere to go.'], mate2: ['Mate in two', 'A check, a forced reply, and mate.'], save: ['Danger', 'Something of yours is about to go. Do something about it.'], queen: ['Passed pawns', 'Get the pawn home before they can stop it.'],
};
const DAYS = 864e5, REST = [1, 2, 5, 12, 30, 90]; // days before something comes back, longer each time you get it
const notes = () => S.study ??= { cards: {}, ideas: {} };
const mineOf = g => v => clamp(g.me ? -v : v, -30000, 30000), tame = v => clamp(v, -1200, 1200), sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- a second engine, for reading ---------- */
let tutor, tid = 0; const asked = new Map(); const rest = () => { tutor?.terminate(); tutor = null };
function tut(q) {
  return new Promise(done => {
    const id = ++tid, here = () => { if (!asked.delete(id)) return; const P = play(q.moves, q.fen), t = think(P, Math.min(q.ms, 200)); done({ move: t.move, score: P.side ? -t.score : t.score }) }; asked.set(id, done);
    if (!tutor) try { tutor = new Worker('worker.js'); tutor.onmessage = ({ data: d }) => { const f = asked.get(d.id); asked.delete(d.id); f?.(d) }; tutor.onerror = e => { e.preventDefault?.(); rest() } } catch { tutor = null }
    if (!tutor) return setTimeout(here, 30); tutor.postMessage({ ...q, id }); setTimeout(() => { if (asked.has(id)) { rest(); here() } }, q.ms + 9000);
  });
}
// A move and what follows from it, on until the taking stops
async function lineFrom(moves, fen, first, ms = 160, most = 5) {
  const line = [first]; while (line.length < most) { const P = play([...moves, ...line], fen); if (P.over() || line.length > 2 && settled(P)) break; const r = await tut({ moves: [...moves, ...line], fen, ms }); if (!r.move) break; line.push(r.move) } return line;
}

/* ---------- reading your games ---------- */
let reading = false;
async function readGames() {
  if (reading) return; reading = true; try {
    for (let g; g = S.games.slice(0, 12).find(g => !g.read);) { await readOne(g); g.read = 1; save(); if (!$('#over').hidden && $('#studies')) studies(); if (screen === 'play' && G.res && G.id === g.id && g.slips.length) panel() }
  } catch (e) { console.warn(e) } finally { reading = false; if (screen !== 'study') rest(); if (!$('#over').hidden && $('#studies')) studies() }
}
// Never while you're playing, or when you're not looking
const lull = async () => { while (screen === 'play' && !G.res || document.hidden) await sleep(700) };
async function readOne(g) {
  const n = g.moves.length, sc = [], best = [], me = mineOf(g), out = [];
  for (let v = 0; v <= n; v++) { await lull(); const P = play(g.moves.slice(0, v)), o = P.over(); if (o) { sc[v] = o.w === 2 ? 0 : o.w ? -30000 : 30000; continue } const r = await tut({ moves: g.moves.slice(0, v), ms: 110 }); sc[v] = r.score; best[v] = r.move }
  const drop = (a, b) => tame(me(a)) - tame(me(b)), c = [];
  for (let v = g.me; v < n; v += 2) if (best[v] && best[v] !== g.moves[v] && drop(sc[v], sc[v + 1]) >= 130 && me(sc[v]) > -500) c.push([v, drop(sc[v], sc[v + 1])]);
  // The worst few get a proper look before anything is said about them
  for (const [v] of c.sort((a, b) => b[1] - a[1]).slice(0, 7)) {
    await lull(); const to0 = g.moves.slice(0, v), to1 = g.moves.slice(0, v + 1), P = play(to0), a = await tut({ moves: to0, ms: 800 }), o = play(to1).over(), b = o ? { score: o.w === 2 ? 0 : o.w ? -30000 : 30000 } : await tut({ moves: to1, ms: 800 });
    if (!a.move || a.move === g.moves[v] || drop(a.score, b.score) < 140 || me(b.score) > 350 && me(a.score) < 29000) continue; // still winning comfortably isn't worth a lesson
    const line = await lineFrom(to0, undefined, a.move), bad = b.move ? await lineFrom(to1, undefined, b.move) : [], w = blame(P, g.moves[v], bad, me(b.score)), d = praise(P, line, me(a.score)); if (w.k === 'quiet' && d.k === 'quiet') continue; // only what has a plain reason is worth handing back
    out.push({ v, line, bad, sc: me(a.score), bs: me(b.score), h: habit(w.k, d.k) }); if (out.length > 4) break;
  }
  g.slips = out.sort((a, b) => a.v - b.v);
}

/* ---------- what to study ---------- */
const idOf = (g, s) => g.id + ':' + s.v, allSlips = () => S.games.flatMap(g => (g.slips || []).map(s => ({ g, s, id: idOf(g, s) })));
const isDue = x => { const c = notes().cards[x.id]; return !c || c.due <= Date.now() }, owed = () => allSlips().filter(isDue);
const lesson = (k, i) => ({ k, i, f: IDEAS[k][i][0], line: IDEAS[k][i][1], sc: IDEAS[k][i][2] }), solved = k => (notes().ideas[k] || []).length;
// The habit that costs you most, over your last ten games
function worst() { const n = {}; let t = 0; for (const g of S.games.slice(0, 10)) for (const s of g.slips || []) { n[s.h] = (n[s.h] || 0) + 1; t++ } const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return t > 2 ? { k, n: n[k], t } : null }
function begin() {
  const L = owed().sort((a, b) => (notes().cards[a.id]?.due || 0) - (notes().cards[b.id]?.due || 0) || b.g.id - a.g.id).slice(0, 5), w = worst(), ks = Object.keys(NOTE), first = w && HABITS[w.k][2]; if (first) ks.sort((a, b) => (b === first) - (a === first));
  // Up to five at a sitting, filled out with ideas you haven't got yet, one of each
  const open = k => IDEAS[k].map((_, i) => i).filter(i => !(notes().ideas[k] || []).includes(i)); for (let r = 0; L.length < 5 && r < 8; r++) for (const k of ks) if (L.length < 5 && open(k)[r] !== undefined && (r || k === first || Math.random() < .7)) L.push(lesson(k, open(k)[r]));
  if (!L.length) for (const k of ks.sort(() => Math.random() - .5).slice(0, 5)) L.push(lesson(k, Math.random() * IDEAS[k].length | 0)); sit(L);
}
let desk = null; // what's on the board now, and how it's going
function sit(list) { desk = { list, i: 0, clean: 0 }; pose() }
function pose() {
  const { list, i, clean } = desk, q = list[i]; desk = { list, i, clean, q, state: 'ask', tries: 0, clue: 0, text: '' }; quit(); $('#over').hidden = true;
  if (q.g) load({ id: 'study', me: q.g.me, bot: q.g.bot, moves: q.g.moves.slice(0, q.s.v), res: null, free: true }); else load({ id: 'study', me: new Pos(q.f).side, bot: 0, moves: [], fen: q.f, res: null, free: true });
  desk.line = q.line || q.s.line; desk.goal = q.sc ?? q.s.sc; desk.d = praise(base(), desk.line, desk.goal); busy = false; show('study');
}
// Why it's right. When it wins nothing by itself, the point is what your own move ran into
function why(t) { const { q, d } = t; if (!q.g || d.k !== 'quiet') return d.text; const P = base(), m = q.g.moves[q.s.v]; return `${P.san(t.line[0])} avoids that. After ${P.san(m)}, ${blame(P, m, q.s.bad, q.s.bs).text.replace(/^After /, 'after ')}`.replace(/After (\S+), after (\S+) you/, 'After $1 and $2 you') }
const base = () => play(desk.q.g ? desk.q.g.moves.slice(0, desk.q.s.v) : [], desk.q.f);
function put2(m) { const p = G.pos.b[from(m)], got = G.pos.b[to(m)] || extra(m) === 2; sel = -1; drag = null; G.moves.push(m); name(); V = G.moves.length; land(m, p, got, G.pos.check()); $('#say').textContent = G.sans.at(-1); paint() }
async function answer(m) {
  const t = desk, P = base(), s = P.san(m), here = () => desk === t && screen === 'study'; feel(12); t.state = 'think'; put2(m); panel(); if (m === t.line[0]) return right(why(t), true);
  const o = G.pos.over(), me = mineOf(G); let v, r = {}; if (o) v = o.w === 2 ? 0 : o.w === G.me ? 30000 : -30000; else { r = await tut({ moves: G.moves, fen: G.fen, ms: 500 }); if (!here()) return; v = me(r.score) }
  const best = P.san(t.line[0]), mate = t.goal > 29000;
  const ease = t.d.k === 'quiet' || t.d.k === 'save' ? 110 : 60; // when it's about not losing something, there's often more than one way
  if (mate ? v >= t.goal : v >= t.goal - ease) return right(`${s} works just as well as ${best}.`);
  if (mate ? v > 500 : v >= t.goal - ease - 60) { t.state = 'near'; t.text = mate ? v > 29000 ? 'That mates too, only slower.' : 'You’re still winning, but there’s mate here.' : 'That’s a decent move. There’s a better one.'; return panel() }
  const line = r.move ? await lineFrom(G.moves, G.fen, r.move, 120) : []; if (!here()) return; t.tries++; t.text = o ? o.w === 2 ? `That’s ${o.how}. Half a point, when you had more.` : 'That loses on the spot.' : (b => b.k === 'quiet' ? `${s} lets the chance go. After ${G.pos.san(r.move)}, it’s gone.` : b.text)(blame(P, m, line, v)); t.state = 'wrong'; tap(300, .16); panel(); if (r.move) { await sleep(450); if (here() && t.state === 'wrong') put2(r.move) }
}
function mark(clean) { const q = desk.q, b = notes(); if (clean) desk.clean++; if (q.g) { const c = b.cards[q.id] ??= { n: 0 }; c.n = clean ? c.n + 1 : 0; c.due = Date.now() + (clean ? REST[Math.min(c.n, 5)] : .8) * DAYS } else if (clean && !(b.ideas[q.k] ??= []).includes(q.i)) b.ideas[q.k].push(q.i); save() }
function right(text, on) { const t = desk, clean = !t.tries && !t.clue; t.state = 'right'; t.clean1 = clean; t.text = text; if (clean) mark(true); else mark(false); chord([0, 4, 7], .07, .09); panel(); if (on) playOn(t) }
// The rest of the line, so you see what it was for
async function playOn(t) { for (const m of t.line.slice(1)) { await sleep(1000); if (desk !== t || screen !== 'study' || !['right', 'shown'].includes(t.state) || V !== G.moves.length || G.pos.over()) return; put2(m) } }
function retry() { const t = desk; load({ ...G, moves: t.q.g ? t.q.g.moves.slice(0, t.q.s.v) : [] }); t.state = 'ask'; t.text = ''; paint2(); }
const paint2 = () => { board(); panel() };
function reveal() { const t = desk; if (t.state !== 'ask' || G.moves.length !== (t.q.g ? t.q.s.v : 0)) retry(); t.state = 'shown'; t.text = why(t); mark(false); put2(t.line[0]); panel(); playOn(t) }
function clue() { desk.clue = Math.min(2, desk.clue + 1); feel(6); paint(); panel() }
function next() { if (desk.i + 1 < desk.list.length) { desk.i++; return pose() } const { clean, list } = desk; desk = null; rest(); show('home'); studies(`${clean} of ${list.length} at the first try.`); if (S.games.some(g => !g.read)) readGames() }
const who = q => q.g ? ['Your game', `Against ${called(q.g)}, ${day(q.g.date)}. You played ${base().san(q.g.moves[q.s.v])}.`] : NOTE[q.k];
function lectern() { // the card, while studying
  const t = desk, n = t.clue, m = t.line[0], P = base(), k = MAN[P.b[from(m)] & 7], h = { ask: n ? n > 1 ? 'That’s the square' : `Move the ${k}` : t.q.g ? 'Find something better' : t.goal > 29000 ? 'Find the mate' : 'Find the move', think: 'Let’s see', near: 'Nearly', wrong: 'Not that one', right: t.clean1 ? 'That’s it' : 'There it is', shown: 'Here it is' }[t.state];
  const sub = t.state === 'ask' ? n ? 'Now see why it works.' : `You have ${G.me ? 'black' : 'white'}.${t.q.g ? ' ' + (t.goal > 29000 ? 'There was mate here.' : 'Your move gave something away.') : ''}` : t.text || '&nbsp;', end = t.i + 1 === t.list.length;
  go((t.i + (t.state === 'right' || t.state === 'shown' ? 1 : 0)) / t.list.length);
  return `<h2>${h}</h2><p class="sub why">${sub}</p><div class="acts">${rnd1('shut', 'home', 'Home')}${t.state === 'ask' ? rnd1('clue', 'hint', 'A clue', n > 1) : ''}<span></span>${t.state === 'ask' ? btn('reveal', 'Show me') : t.state === 'near' || t.state === 'wrong' ? btn('reveal', 'Show me') + btn('retry', 'Try again', 'go') : t.state === 'think' ? '' : btn('next', end ? 'Done' : 'Next', 'go')}</div>`;
}

/* ---------- the page ---------- */
const HAVE = { mate: 'Missed a mate', back: 'Missed a mate', free: 'Missed a free piece', fork: 'Missed a fork', pin: 'Missed a pin', skewer: 'Missed a skewer', open: 'Missed a discovery', queen: 'Missed a pawn run', save: 'Left something in danger', quiet: 'Lost the thread' }, LOST = { mated: 'Allowed a mate', hung: 'Left something to take', left: 'Left one unguarded', forked: 'Walked into a tactic', tactic: 'Walked into a tactic' };
const titleOf = ({ g, s }) => { const P = play(g.moves.slice(0, s.v)), b = blame(P, g.moves[s.v], s.bad, s.bs).k; return LOST[b] || HAVE[idea(P, s.line, s.sc).k] };
function studies(done = '') {
  const o = $('#over'), at = $('#studies') && !o.hidden ? o.scrollTop : 0, L = allSlips(), D = L.filter(isDue), w = worst(), unread = S.games.slice(0, 12).filter(g => !g.read).length, had = S.games.length; o.hidden = false;
  const lead = w ? `<p class="sub">What costs you most</p><h2>${HABITS[w.k][0]}</h2><p class="tip">${HABITS[w.k][1]}</p><p class="sub">${w.n} of your last ${w.t} slips</p>` : L.length ? `<h2>${many(L.length, 'slip')} to learn from</h2><p class="tip">A few more games and this page will know your habits.</p>` : `<h2>${had ? unread ? 'Reading your games' : 'Clean games so far' : 'Learn from your own games'}</h2><p class="tip">${had && !unread ? 'No real slips to go over yet.' : 'Your mistakes come back here for you to put right.'} Until then, here are the ideas that win most games.</p>`;
  o.innerHTML = `<div id="studies"><div class="line"><h1>Study</h1>${rnd1('close', 'home', 'Close')}</div><div class="lead">${done ? `<p class="done1">${done}</p>` : ''}${lead}<div class="acts">${btn('begin', D.length ? `Start, ${['', 'one', 'two', 'three', 'four', 'five'][Math.min(5, D.length)]} from your games` : 'Start', 'go')}</div>${unread && had ? `<p class="sub">Reading ${unread === 1 ? 'your last game' : `${unread} more games`}…</p>` : ''}</div>
${L.length ? `<h2 class="part">From your games</h2><div class="hang">${[...D, ...L.filter(x => !isDue(x))].slice(0, 12).map((x, i) => `<button class="work" data-a="slip" data-n="${x.id}"><span class="mini" style="--r:${[-.7, .5, -.3, .9][i % 4]}deg">${mini({ me: x.g.me, moves: x.g.moves.slice(0, x.s.v) })}</span><b>${titleOf(x)}</b><small>Against ${called(x.g)}, ${day(x.g.date)}</small><small>${notes().cards[x.id]?.n ? `Put right, back ${day(notes().cards[x.id].due)}` : notes().cards[x.id] ? 'Have another go' : 'New'}</small></button>`).join('')}</div>` : ''}
<h2 class="part">Ideas</h2><div class="rows">${Object.entries(NOTE).map(([k, [n, d]]) => `<button class="row" data-a="idea" data-n="${k}"><span class="g">${n}<small>${d}</small></span><span class="sub">${solved(k)} of ${IDEAS[k].length}</span>${ico('right')}</button>`).join('')}</div></div>`; snip(o); o.scrollTop = at;
}
