// The app itself: games, the rating, and what's kept on the phone
const { test } = require('node:test'), assert = require('node:assert/strict'), { open } = require('./page.js');
const mine = '!!G && live() && !busy && G.pos.side === G.me', sound = `(() => { const P = new Pos(); for (const m of G.moves) { if (!P.legal().includes(m)) return false; P.make(m) } return P.key() === G.pos.key() && G.sans.length === G.moves.length })()`;
// Plays on until the game ends or n of your moves have gone. how picks each move
async function playOn(p, n = 999, how = 'L[Math.random() * L.length | 0]') { for (; n--;) { if (!await p.pass(1e6, () => p.run(`!!G.res || ${mine}`))) assert.fail('nobody moved'); if (p.run('!!G.res')) return; p.run(`{ const L = G.pos.legal(); move(${how}) }`) } }

test('take a move back and play another at once, and they answer the new one', async () => {
  for (let i = 0; i < 12; i++) {
    const p = open(); p.run('A.first("900")'); await p.pass(1e4, () => p.run(mine));
    p.run('move(G.pos.find("e4"))'); await p.pass(300); p.run('A.undo()'); p.run('move(G.pos.find("a4"))'); await p.pass(470); assert.equal(p.run('G.moves.length'), 1, 'that was the answer to the move taken back'); await p.pass(1e5, () => p.run(mine));
    assert.equal(p.run('G.moves.length'), 2); assert.ok(p.run(sound)); await p.pass(1e5); assert.equal(p.run('G.moves.length'), 2, 'and only once');
  }
});

test('asking whether to resign waits for your answer, not for their move', async () => {
  const p = open(); p.run('A.first("900")'); await playOn(p, 4); assert.ok(!p.run(mine)); p.run('A.flag()'); await p.pass(1e6, () => p.run(mine)); assert.equal(p.run('confirmFlag'), true); p.run('A.no()'); assert.equal(p.run('confirmFlag'), false);
  p.run('A.flag()'); p.run('move(G.pos.legal()[0])'); assert.equal(p.run('confirmFlag'), false, 'playing on is an answer'); p.run('A.flag()'); p.run('A.yes()'); assert.equal(p.run('G.res.how'), 'resigning'); assert.equal(p.run('confirmFlag'), false);
});

test('whole games, start to finish, keep to the rules', async () => {
  const p = open(); p.run('A.first("500")');
  for (let g = 0; g < 4; g++) { if (g) p.run('A.new()'); assert.equal(p.run('G.me'), g % 2, 'sides take turns'); await playOn(p); assert.ok(p.run(sound)); assert.equal(p.run('S.games.length'), g + 1); assert.equal(p.run('S.cur'), null) }
  assert.deepEqual(p.errors, []);
});

test('a game survives closing the app, at any moment', async () => {
  const store = {}; let p = open(store); p.run('A.first("900")'); await playOn(p, 6);
  for (const wait of [0, 100, 2000]) { await p.pass(wait); const was = p.run('G.moves.join()'), talk = p.run('G.bot'); p = open(store); assert.equal(p.run('screen'), 'home'); assert.equal(p.run('S.cur.moves.join()'), was); p.run('A.resume()'); await p.pass(1e6, () => p.run(mine)); assert.equal(p.run('G.bot'), talk); assert.ok(p.run(`G.moves.join().startsWith('${was}')`) && p.run(sound)); p.run('move(G.pos.legal()[0])') }
  await playOn(p); assert.equal(p.run('S.games.length'), 1); const elo = p.run('S.elo'); p = open(store); assert.equal(p.run('S.elo'), elo); assert.equal(p.run('S.games.length'), 1);
});

test('what older versions kept still loads', async () => {
  // Exactly what 1.0 wrote, before Rubato, remarks, haptics and Study
  const moves = [137748, 139876, 4742, 10609, 6405]; // e4 e5 Nf3 Nc6 Bc4, as numbers. If these ever change, every kept game breaks
  const v1 = { elo: 912, best: 930, hist: [{ s: 1, e: 930 }, { s: 0, e: 912 }], games: [{ id: 1, date: 1.7e12, me: 0, bot: 900, moves, free: false, res: { s: 0, how: 'resigning' }, was: 930, now: 912 }], cur: { id: 2, date: 1.7e12, me: 1, bot: 890, moves, free: false }, next: 0, opt: { mode: 'dark', sound: false, dots: true } };
  const store = { etude1: JSON.stringify(v1) }, p = open(store); assert.equal(p.run('S.elo'), 912); assert.equal(p.run('S.opt.sound'), false); assert.equal(p.run('S.opt.foe'), 'rubato'); assert.equal(p.run('S.opt.talk'), true);
  p.run('A.resume()'); assert.equal(p.run('called(G)'), 'Sonnet'); assert.equal(p.run('G.bend'), undefined); await playOn(p, 3); assert.ok(p.run(sound)); p.run('A.shut()');
  p.run('A.hang()'); p.run('A.see(1)'); await p.pass(5000); assert.equal(p.run('G.open'), 'Italian Game'); p.run('A.shut()'); p.run('A.study()'); await p.pass(1e6, () => p.run('S.games.every(g => g.read)')); assert.ok(p.run('S.games.every(g => g.read)')); assert.deepEqual(p.errors, []);
  for (const junk of ['', '{', 'null', '[]', '{"elo":900}']) assert.equal(open({ etude1: junk }).run('screen'), 'home');
});

test('slips from a game that just ended can be put right from its card', async () => {
  const p = open(); p.run('A.first("900")'); let n = 0; for (; !n; n = p.run('fresh().length')) { await playOn(p); assert.equal(p.run('screen'), 'play'); await p.pass(1e6, () => p.run('S.games[0].read')); if (!p.run('fresh().length')) p.run('A.new()') }
  p.run('panel()'); assert.match(p.run(`$('#body').innerHTML`), new RegExp(`data-a="mend">${n} to study`)); const id = p.run('G.id'); p.run('A.mend()'); assert.equal(p.run('screen'), 'study'); assert.ok(p.run(`desk.list.length === ${n} && desk.list.every(x => x.g.id === ${id})`));
  p.run('move(desk.line[0])'); await p.pass(20000); assert.equal(p.run('desk.state'), 'right'); assert.equal(p.run(`S.games.flatMap(g => g.id === ${id} ? g.slips : []).length`), n); assert.equal(p.run('Object.keys(S.study.cards).length'), 1); assert.deepEqual(p.errors, []);
});

test('looking back never changes the game', async () => {
  const p = open(); p.run('A.first("500")'); await playOn(p, 12); p.run('A.yes()'); const was = p.run('S.games[0].moves.join()'), n = p.run('G.moves.length'); p.run('A.look()'); await p.pass(3000);
  p.run('A.to(5)'); await p.pass(1000); p.run('{ const L = G.view.legal(); attempt(L.find(m => m !== G.moves[V])) }'); await p.pass(1000); assert.equal(p.run('G.moves.length'), 6); assert.ok(p.run('!!was0')); p.run('A.best()'); await p.pass(1000); p.run('A.rejoin()');
  assert.equal(p.run('V'), 5); assert.equal(p.run('G.moves.length'), n); assert.equal(p.run('S.games[0].moves.join()'), was); p.run('attempt(G.moves[V])'); assert.equal(p.run('V'), 6); assert.equal(p.run('was0'), null, 'the move that was played isn’t a what if');
});

/* ---------- the rating ---------- */
// One finished game against an opponent who played at bot, without playing it
const result = (p, s, bot) => p.run(`(() => { load({ id: 1, date: 1, me: 0, bot: ${bot}, moves: [], free: false }); screen = 'play'; const was = S.elo; finish({ w: ${s} === .5 ? 2 : ${s} ? 0 : 1, how: 'x' }); return S.elo - was })()`);
test('winning makes the next one harder, losing easier, and it stays in bounds', () => {
  const p = open(); p.run('S.elo = 1000'); let f = p.run('foe()'); assert.equal(f, 1000);
  for (let i = 0; i < 5; i++) { assert.ok(result(p, 1, f) > 0); const n = p.run('foe()'); assert.ok(n > f); f = n }
  for (let i = 0; i < 8; i++) { assert.ok(result(p, 0, f) < 0); const n = p.run('foe()'); assert.ok(n < f); f = n }
  for (const s of [0, 1]) { const q = open(); q.run('S.elo = 1000'); for (let i = 0; i < 400; i++) { result(q, s, q.run('foe()')); const b = q.run('foe()'); assert.ok(b >= q.run('LOW') && b <= q.run('HIGH') && Number.isInteger(b) && q.run('S.elo') >= 100) } }
  const q = open(); q.run('S.elo = 1000'); q.run('G = null'); q.run(`load({ id: 1, date: 1, me: 0, bot: 1000, moves: [], free: true }); screen = 'play'; finish({ w: 0, how: 'x' })`); assert.equal(q.run('S.elo'), 1000, 'a game with help isn’t rated');
});
test('it finds players of any strength, wherever they start', () => {
  for (const real of [300, 800, 1400, 2000]) for (const start of [500, 900, 1400]) { const p = open(); p.run(`S.elo = ${start}`); const late = []; for (let i = 0; i < 160; i++) { const f = p.run('foe()'); result(p, Math.random() < 1 / (1 + 10 ** ((f - real) / 400)) ? 1 : 0, f); if (i > 60) late.push(p.run('S.elo')) } const mean = late.reduce((a, b) => a + b) / late.length; assert.ok(Math.abs(mean - real) < 130, `${real} from ${start} came out at ${mean | 0}`) }
});
