'use strict';
// Works out why a move is good or bad, and says so. Everything it claims is read off the board, never guessed: when it can't see a plain reason it says that.
const MAN = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], COST = [0, 1, 3, 3, 5, 9, 99];
const kindAt = (P, s) => P.b[s] & 7, theirsAt = (P, s, c) => P.b[s] && P.b[s] >> 3 !== c;
const points = (P, c) => { let n = 0; P.b.forEach((p, s) => { if (p && !(s & 136) && (p & 7) < 6) n += (p >> 3 === c ? 1 : -1) * COST[p & 7] }); return n };
// What the side to move comes out ahead by if it takes on t and both sides keep taking there, stopping when it suits them. m is the first capture, if it's settled
function swap(P, t, m) {
  let best = m === undefined ? 0 : -99; const L = m === undefined ? P.gen(true).filter(o => to(o) === t && (P.b[t] || extra(o) === 2)).sort((a, b) => COST[kindAt(P, from(a))] - COST[kindAt(P, from(b))]) : [m];
  for (const o of L) { const got = COST[extra(o) === 2 ? 1 : kindAt(P, t)] + (promo(o) ? COST[promo(o)] - 1 : 0); if (!P.make(o)) continue; best = Math.max(best, got - swap(P, t)); P.undo(); break }
  return best;
}
// Squares a piece on s bears on
function eyes(P, s) {
  const p = P.b[s], k = p & 7, c = p >> 3, out = []; if (k === 1) { for (const o of [15, 17]) { const t = s + (c ? -o : o); if (!(t & 136)) out.push(t) } return out }
  for (const o of DIRS[k]) { let t = s + o; while (!(t & 136)) { out.push(t); if (P.b[t] || k === 2 || k === 6) break; t += o } } return out;
}
// The things on t that would hurt to lose to the piece on s: worth more than it, or with nobody guarding them
const targets = (P, s, c) => eyes(P, s).filter(t => theirsAt(P, t, c) && (COST[kindAt(P, t)] > COST[kindAt(P, s)] || kindAt(P, t) > 1 && !P.hit(t, c ^ 1)));
const after = (P, m, f) => { P.make(m); const r = f(P); P.undo(); return r };
const joined = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const both = w => { const n = {}; w.forEach(([k]) => n[k] = (n[k] || 0) + 1); return joined(Object.keys(n).sort((a, b) => b - a).map(k => n[k] > 1 ? `${n[k] === 2 ? 'two' : 'three'} ${MAN[k]}s` : MAN[k])) };
// Plays a line out and says what it won, once the taking has stopped
function profit(P, line) {
  const c = P.side, was = points(P, c); let n = 0; for (const m of line) { if (!P.make(m)) break; n++ }
  let rest = 0; for (const m of P.gen(true)) if (P.b[to(m)]) { if (!P.make(m)) continue; P.undo(); rest = Math.max(rest, swap(P, to(m), m)) }
  const now = points(P, c) + (P.side === c ? rest : -rest); while (n--) P.undo(); return now - was;
}
const prize = n => n >= 8 ? 'a queen' : n >= 5 ? 'a rook' : n >= 3 ? 'a piece' : n === 2 ? 'material' : 'a pawn';
// What kind of good move is this? line is it and what follows, score is for whoever plays it
function idea(P, line, score) {
  const m = line[0], c = P.side, f = from(m), t = to(m), k = promo(m) || kindAt(P, f), took = extra(m) === 2 ? 1 : kindAt(P, t), win = profit(P, line);
  if (score > 29000) { const n = Math.ceil((30000 - score) / 2); let last = null; for (const o of line) { last = o; P.make(o) } const K = P.king[P.side], done = P.check() && !P.legal().length, home = P.side ? 7 : 0, back = done && kindAt(P, to(last)) > 3 && K >> 4 === home && to(last) >> 4 === home && [15, 16, 17].filter(o => P.b[K + (home ? -o : o)] === (1 | P.side << 3)).length > 1; line.forEach(() => P.undo()); return { k: back ? 'back' : 'mate', n, win } }
  if (took) { const net = swap(P, t, m); if (net >= 1) return { k: 'free', what: took, at: t, net, bare: after(P, m, P => !P.hit(t, P.side)), win } }
  if (win >= 2 || win >= 1 && k === 1) {
    const r = after(P, m, P => {
      const safe = swap(P, t) <= 0, T = targets(P, t, c); if (safe && T.length > 1) return { k: 'fork', what: T.map(s => [kindAt(P, s), s]) };
      // A piece that got out of the way of another
      for (let s = 0; s < 120; s++) if (!(s & 136) && s !== t && P.b[s] && P.b[s] >> 3 === c && [3, 4, 5].includes(kindAt(P, s))) { const now = targets(P, s, c); P.undo(); const was = P.b[s] ? eyes(P, s) : now; P.make(m); const hit = now.find(x => !was.includes(x)); if (hit !== undefined) return { k: 'open', by: kindAt(P, s), what: kindAt(P, hit), at: hit } }
      if (safe && k > 2 && k < 6) for (const o of DIRS[k]) { let s = t + o; while (!(s & 136) && !P.b[s]) s += o; if (s & 136 || !theirsAt(P, s, c)) continue; let z = s + o; while (!(z & 136) && !P.b[z]) z += o; if (z & 136 || !theirsAt(P, z, c)) continue;
        const a = kindAt(P, s), b = kindAt(P, z); if (a > 1 && COST[b] > COST[a] && COST[b] > COST[k]) return { k: 'pin', what: a, at: s, behind: b }; if (b > 1 && COST[a] > COST[b] && COST[a] > COST[k] && (COST[b] > COST[k] || !P.hit(z, c ^ 1))) return { k: 'skewer', what: a, at: s, behind: b } }
    }); if (r) return { ...r, win };
  }
  if (line.some((o, i) => !(i & 1) && promo(o))) return { k: 'queen', win };
  // Was something of yours about to be taken?
  if (!P.check()) { P.pass(); const loose = []; for (let s = 0; s < 120; s++) if (!(s & 136) && P.b[s] && P.b[s] >> 3 === c && kindAt(P, s) < 6 && P.hit(s, c ^ 1) && swap(P, s) >= 2) loose.push(s); P.unpass(); loose.sort((a, b) => COST[kindAt(P, b)] - COST[kindAt(P, a)]);
    for (const s of loose) if (after(P, m, P => swap(P, s === f ? t : s) < 2)) return { k: 'save', what: kindAt(P, s), at: s, win } }
  return { k: 'quiet', win };
}
// "It wins a piece", but only when it does
const won = d => d.win >= 1 ? ` It wins ${prize(d.win)}.` : '';
function praise(P, line, score) {
  const d = idea(P, line, score), s = P.san(line[0]), on = d.at === undefined ? '' : sqName(d.at), sum = {
    mate: () => d.n < 2 ? `${s} is mate.` : `${s} forces mate in ${d.n}.`,
    back: () => `${d.n < 2 ? `${s} is mate.` : `${s} forces mate in ${d.n}.`} The king is shut in by its own pawns.`,
    free: () => d.bare ? `${s} just takes. Nothing was guarding the ${MAN[d.what]} on ${on}.` : `${s} takes the ${MAN[d.what]}, and you’re ahead even if they take back.`,
    fork: () => `${s} forks the ${both(d.what)}. They can only save one.${won(d)}`,
    open: () => `${s} uncovers your ${MAN[d.by]}, which ${d.what === 6 ? 'gives check' : `hits the ${MAN[d.what]} on ${on}`}.${won(d)}`,
    pin: () => `${s} pins the ${MAN[d.what]} on ${on}. ${d.behind === 6 ? 'The king is behind it, so it’s stuck.' : `Move it, and the ${MAN[d.behind]} behind it is next.`}${won(d)}`,
    skewer: () => `${s} skewers the ${MAN[d.what]}, with the ${MAN[d.behind]} right behind it.${won(d)}`,
    queen: () => `${s} gets a pawn home. They can’t stop it.`,
    save: () => `Your ${MAN[d.what]} on ${on} was in danger. ${s} deals with that.`,
    quiet: () => d.win >= 2 ? `${s} starts something. A few moves on, it wins ${prize(d.win)}.` : `${s} doesn’t win anything at once. It leaves you better placed than the rest.`,
  }[d.k](); return { ...d, text: sum };
}
// Why a move was a mistake: P is the position it was played in, m the move, line their best answer and on, score how it stood for you after it
function blame(P, m, line, score) {
  const c = P.side, mine = kindAt(P, from(m)), s = P.san(m); if (!line.length) return { k: 'quiet', text: `${s} lets the chance go.` };
  P.make(m); try {
    const r = line[0], a = P.san(r), t = to(r), took = extra(r) === 2 ? 1 : kindAt(P, t), win = profit(P, line);
    if (score < -29000) { const n = Math.ceil((30000 + score) / 2); return { k: 'mated', text: n < 2 ? `${s} allows ${a}, and that’s mate.` : `${s} lets them force mate in ${n}, starting with ${a}.` } }
    if (took && swap(P, t, r) >= 1 && win >= 1) return t === to(m) ? { k: 'hung', text: `${a} takes your ${MAN[took]}${swap(P, t, r) >= COST[took] ? ' for nothing' : ', and you come out behind'}.` } : { k: 'left', text: `${a} takes your ${MAN[took]} on ${sqName(t)}. ${s} left it ${after(P, r, P => P.hit(t, P.side)) ? 'short of guards' : 'with no guard'}.` };
    if (win >= 2) { const d = idea(P, line, 0); if (d.k === 'fork') return { k: 'forked', text: `${a} forks your ${both(d.what)}. You can only save one.` }; if (d.k === 'pin') return { k: 'forked', text: `${a} pins your ${MAN[d.what]} to the ${MAN[d.behind]} behind it.` }; if (d.k === 'skewer') return { k: 'forked', text: `${a} hits your ${MAN[d.what]}, with the ${MAN[d.behind]} behind it.` }; if (d.k === 'open') return { k: 'forked', text: `${a} uncovers an attack on your ${MAN[d.what]}.` }; return { k: 'tactic', text: `After ${a} you lose ${prize(win)} in a few moves.` } }
    if (win >= 1) return { k: 'tactic', text: `After ${a} you lose ${prize(win)}.` };
    return { k: 'quiet', text: took ? `After ${a} you come off worse in the trade.` : `Nothing falls at once, but after ${a} they stand better than they should.` };
  } finally { P.undo() }
}
// What a slip says about how you play. Losing something counts before missing something
const HABITS = {
  loose: ['Leaving things loose', 'Before you let go of a piece, look at what their last move attacks and what yours leaves behind.', 'free'],
  greed: ['Walking past free pieces', 'Look at every capture first, even the silly ones. Some of them are free.', 'free'],
  double: ['Two things at once', 'Look for the move that attacks two things, for you and for them.', 'fork'],
  king: ['Losing sight of a king', 'Every move, look at every check, yours and theirs. It takes a few seconds.', 'mate1'],
  pawn: ['Forgetting the pawns', 'When the board empties, look at your furthest pawn first. It may only need a clear run.', 'queen'],
};
const habit = (bad, good) => bad === 'mated' || good === 'mate' || good === 'back' ? 'king' : bad === 'hung' || bad === 'left' ? 'loose' : good === 'free' ? 'greed' : bad === 'forked' || bad === 'tactic' || ['fork', 'pin', 'skewer', 'open'].includes(good) ? 'double' : good === 'queen' ? 'pawn' : 'loose';
// Has the taking stopped?
const settled = P => !P.check() && !P.gen(true).some(m => P.b[to(m)] && P.make(m) && (P.undo(), swap(P, to(m), m) >= 1));
// Enough moves to see the point: on until it has
function follow3(P, first, best, most = 5) { const line = [first]; P.make(first); while (line.length < most && !P.over() && !(line.length > 2 && settled(P))) { const m = best(P); if (!m) break; line.push(m); P.make(m) } line.forEach(() => P.undo()); return line }
if (typeof module !== 'undefined') module.exports = { swap, idea, praise, blame, habit, profit, follow3, HABITS, points };
