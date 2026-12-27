// The opponent: always a legal move, in good time, at every strength
const { test } = require('node:test'), assert = require('node:assert/strict'), { Pos, rung, reply, rubato, think, RUNGS } = require('../rules.js');
const TRICKY = ['7k/5Q2/6K1/8/8/8/8/8 w - - 0 1', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 'n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1', '8/8/8/K2pP2r/8/8/8/4k3 w - d6 0 1', '4k3/8/8/8/8/8/8/R3K3 w - - 99 80', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', '7k/8/8/8/8/8/6r1/5K2 w - - 0 1', '3Q4/1Q4Q1/4Q3/2Q4R/Q4Q2/3Q4/1Q4Rp/1K1BBNNk w - - 0 1'].map(f => new Pos(f));
for (let g = 0; g < 14; g++) { const P = new Pos(); for (let i = 0; i < 160 && !P.over(); i++) { if (i % 23 === g) { const Q = new Pos(); P.past.forEach(u => Q.make(u.m)); TRICKY.push(Q) } const L = P.legal(); P.make(L[Math.random() * L.length | 0]) } }

RUNGS.forEach((l, i) => test(`legal and prompt at ${l.elo}`, () => { for (const P of TRICKY) { const key = P.key(), n = P.past.length, L = P.legal(), t = performance.now(), r = rung(P, l); assert.ok(L.includes(r.move)); assert.ok(performance.now() - t < 5000); assert.equal(P.key(), key); assert.equal(P.past.length, n); assert.ok(Math.abs(r.score) <= 30000) } }));
test('and at everything between, and past both ends', () => { for (let elo = -200; elo <= 2600; elo += 100) for (const P of TRICKY.slice(0, 12)) { assert.ok(P.legal().includes(reply(P, elo).move)); const r = rubato(P, elo, (elo % 5 - 2) * 100); assert.ok(P.legal().includes(r.move)); assert.ok(r.at >= RUNGS[0].elo && r.at <= RUNGS.at(-1).elo) } });
test('it stops when told to', () => { const P = TRICKY[2]; for (const ms of [20, 100, 400]) { const t = performance.now(); assert.ok(P.legal().includes(think(P, ms).move)); assert.ok(performance.now() - t < ms + 150) } });
test('it finds mate and doesn’t give a won game away', () => {
  assert.equal(think(new Pos('6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1'), 300).score, 29999); assert.ok(think(new Pos('kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1'), 1500).score >= 29997);
  const P = new Pos('8/8/8/4k3/8/8/8/R3K3 w - - 0 1'); while (!P.over()) P.make(think(P, 40).move); assert.equal(P.over().how, 'checkmate', 'king and rook');
});
test('each strength beats the one two below', () => {
  for (const [a, b] of [[0, 2], [2, 4]]) { let s = 0; const N = 10; for (let g = 0; g < N; g++) { const P = new Pos(); for (let i = 0; i < 4; i++) { const L = P.legal(); P.make(L[Math.random() * L.length | 0]) } let o; while (!(o = P.over())) P.make(rung(P, RUNGS[P.side === g % 2 ? b : a]).move); s += o.w === 2 ? .5 : o.w === g % 2 ? 1 : 0 } assert.ok(s > N * .55, `${RUNGS[b].elo} scored ${s} of ${N} against ${RUNGS[a].elo}`) }
});
test('Rubato eases off when you’re behind and pushes when you’re ahead', () => {
  const at = f => { const P = new Pos(f); let bend = 0; for (let i = 0; i < 4; i++) bend = rubato(P, 1200, bend).bend; return bend }; // it's their move, as black
  assert.ok(at('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR b KQkq - 0 1') < -100, 'you’re a knight down'); assert.ok(at('r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1') > 100, 'you’re a knight up'); assert.equal(Math.abs(at('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1')), 0, 'it lets a won game be won');
});
