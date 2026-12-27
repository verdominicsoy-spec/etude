// The rules, against published numbers. Run everything with: node --test
const { test } = require('node:test'), assert = require('node:assert/strict');
const { Pos, from, to, promo, sqName } = require('../rules.js');
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const at = s => (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97;
const go = (P, ...ms) => { for (const s of ms) { const m = P.legal().find(m => sqName(from(m)) + sqName(to(m)) + (promo(m) ? ' PNBRQK'[promo(m)].toLowerCase() : '') === s); assert.ok(m, `${s} should be legal`); P.make(m) } return P };
const can = (P, s) => P.legal().some(m => sqName(from(m)) + sqName(to(m)) === s);
const perft = (P, d) => { let n = 0; if (d === 1) return P.legal().length; for (const m of P.gen()) if (P.make(m)) { n += perft(P, d - 1); P.undo() } return n };

// https://www.chessprogramming.org/Perft_Results
for (const [name, fen, counts] of [
  ['the start', START, [20, 400, 8902, 197281, 4865609]],
  ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['position 4 the other way up', 'r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', [6, 264, 9467, 422333]],
  ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
  ['position 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890, 3894594]],
]) test(`perft, ${name}`, () => counts.forEach((n, i) => assert.equal(perft(new Pos(fen), i + 1), n, `depth ${i + 1}`)));

test('taking a move back puts everything back', () => {
  const see = P => JSON.stringify([[...P.b], P.side, P.castle, P.ep, P.half, P.full, P.h1, P.h2, P.king]);
  for (let g = 0; g < 60; g++) {
    const P = new Pos(), trail = []; for (let i = 0; i < 150; i++) { const L = P.legal(); if (!L.length) break; trail.push(see(P)); P.make(L[Math.random() * L.length | 0]);
      // the running hash is the one you'd get from scratch
      const Q = new Pos(); Q.b.fill(0); Q.h1 = Q.h2 = 0; P.b.forEach((p, s) => p && Q.put(s, p)); Q.side = P.side; Q.castle = P.castle; Q.ep = P.ep; if (Q.side) { const E = new Pos('8/8/8/8/8/8/8/8 b - - 0 1'), W = new Pos('8/8/8/8/8/8/8/8 w - - 0 1'); Q.h1 ^= E.h1 ^ W.h1; Q.h2 ^= E.h2 ^ W.h2 } Q.rest(); assert.equal(P.key(), Q.key()) }
    while (trail.length) { P.undo(); assert.equal(see(P), trail.pop()) }
  }
});

test('castling', () => {
  const f = (b, r = 'KQkq', s = 'w') => new Pos(`${b} ${s} ${r} - 0 1`), open = 'r3k2r/8/8/8/8/8/8/R3K2R';
  assert.ok(can(f(open), 'e1g1') && can(f(open), 'e1c1') && can(f(open, 'KQkq', 'b'), 'e8g8') && can(f(open, 'KQkq', 'b'), 'e8c8'));
  assert.ok(!can(f(open, 'Qkq'), 'e1g1') && !can(f(open, 'Kkq'), 'e1c1'), 'not without the right');
  assert.ok(!can(f('4k3/8/8/8/8/8/4r3/R3K2R', 'KQ'), 'e1g1') && !can(f('4k3/8/8/8/4r3/8/8/R3K2R', 'KQ'), 'e1c1'), 'not out of check');
  assert.ok(!can(f('4k3/8/8/8/5r2/8/8/R3K2R', 'KQ'), 'e1g1') && !can(f('4k3/8/8/8/6r1/8/8/R3K2R', 'KQ'), 'e1g1'), 'not through or into check');
  assert.ok(can(f('4k3/8/8/8/1r6/8/8/R3K2R', 'KQ'), 'e1c1'), 'only the rook crosses b1');
  assert.ok(!can(f('4k3/8/8/8/8/8/8/RN2K2R', 'KQ'), 'e1c1'), 'nothing in between');
  const P = go(f(open), 'h1h5', 'a8a4'); assert.equal(P.castle, 2 | 4); assert.equal(go(f(open), 'h1h8').castle, 2 | 8, 'a taken rook takes its right with it');
  const G = go(f(open), 'e1g1'); assert.equal(G.b[at('f1')], 4); assert.equal(G.b[at('g1')], 6); assert.equal(G.b[at('h1')], 0);
});

test('en passant', () => {
  const P = go(new Pos(), 'e2e4', 'a7a6', 'e4e5', 'd7d5'); assert.ok(can(P, 'e5d6'));
  const Q = go(new Pos(), 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'g1f3', 'g8f6'); assert.ok(!can(Q, 'e5d6'), 'only straight away');
  go(P, 'e5d6'); assert.equal(P.b[at('d5')], 0); assert.equal(P.b[at('d6')], 1);
  assert.ok(!can(new Pos('8/8/8/K2pP2r/8/8/8/4k3 w - d6 0 1'), 'e5d6'), 'not when both pawns leaving opens the rank');
});

test('promotion', () => {
  const P = new Pos('1n5k/P7/8/8/8/8/8/K7 w - - 0 1'), L = P.legal().filter(m => promo(m)); assert.equal(L.length, 8);
  for (const k of [2, 3, 4, 5]) { const Q = new Pos('1n5k/P7/8/8/8/8/8/K7 w - - 0 1'), m = L.find(m => promo(m) === k && to(m) === at('b8')); Q.make(m); assert.equal(Q.b[at('b8')], k); Q.undo(); assert.equal(Q.b[at('a7')], 1) }
  assert.equal(P.san(L.find(m => promo(m) === 5 && to(m) === at('a8'))), 'a8=Q'); assert.equal(go(new Pos('k7/8/8/8/8/8/p7/7K b - - 0 1'), 'a2a1n').b[0], 2 | 8);
});

test('how games end', () => {
  const how = f => new Pos(f).over()?.how, W = f => new Pos(f).over()?.w;
  assert.equal(how('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'stalemate'); assert.equal(W('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 2);
  assert.equal(how('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'), 'checkmate'); assert.equal(W('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'), 0);
  const F = go(new Pos(), 'f2f3', 'e7e5', 'g2g4', 'd8h4'); assert.deepEqual(F.over(), { w: 1, how: 'checkmate' });
  // Threefold: the start counts as the first
  const P = go(new Pos(), 'g1f3', 'g8f6', 'f3g1', 'f6g8'); assert.equal(P.over(), null); go(P, 'g1f3', 'g8f6', 'f3g1'); assert.equal(P.over(), null); go(P, 'f6g8'); assert.equal(P.over().how, 'repetition');
  // Losing the right to castle makes it a different position
  const C = go(new Pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'h1g1', 'h8g8', 'g1h1', 'g8h8', 'h1g1', 'h8g8', 'g1h1', 'g8h8'); assert.equal(C.over(), null); go(C, 'h1g1', 'h8g8'); assert.equal(C.over().how, 'repetition');
  // Fifty moves each
  assert.equal(how('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'), undefined); assert.equal(go(new Pos('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'), 'a1a2').over().how, 'fifty quiet moves');
  assert.equal(go(new Pos('7k/8/6K1/8/8/8/8/R7 w - - 99 80'), 'a1a8').over().how, 'checkmate', 'mate on the hundredth still counts');
  assert.equal(go(new Pos('4k3/8/8/8/8/8/P7/R3K3 w - - 99 80'), 'a2a3').over(), null, 'a pawn move starts the count again');
  for (const [f, d] of [['4k3/8/8/8/8/8/8/4K3', 1], ['4k3/8/8/8/8/8/8/4KN2', 1], ['4k3/8/8/8/8/8/8/4KB2', 1], ['4kb2/8/8/8/8/8/8/2B1K3', 1], ['4kb2/8/8/8/8/8/8/4KB2', 0], ['4k3/8/8/8/8/8/8/4KNN1', 0], ['4kn2/8/8/8/8/8/8/4KN2', 0], ['4k3/8/8/8/8/8/P7/4K3', 0], ['4k3/8/8/8/8/8/8/R3K3', 0]])
    assert.equal(how(f + ' w - - 0 1'), d ? 'too few pieces' : undefined, f);
});

test('a pawn that can’t legally take in passing doesn’t change the position', () => {
  // The d5 pawn is pinned to its king, so ...exd3 was never possible: the same board three times is a draw
  const P = go(new Pos('4k3/8/8/8/4p3/8/3P4/K3R3 w - - 0 1'), 'd2d4'); go(P, 'e8d8', 'e1d1', 'd8e8', 'd1e1', 'e8d8', 'e1d1', 'd8e8', 'd1e1'); assert.equal(P.over()?.how, 'repetition');
});

test('notation', () => {
  const P = new Pos('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1'); assert.ok(P.legal().every(m => P.find(P.san(m)) === m));
  const Q = new Pos('k7/8/8/3N3N/8/8/8/K6N w - - 0 1'), all = Q.legal().map(m => Q.san(m)); assert.equal(new Set(all).size, all.length); assert.ok(all.includes('Ndf4') && all.includes('Nhf4'));
});
