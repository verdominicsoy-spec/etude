// The rules of chess and the engine. Used by the page and by worker.js.
// Squares are 0x88: rank*16+file, a1 is 0. Pieces: P1 N2 B3 R4 Q5 K6, black adds 8.
const NAME = ' PNBRQK', FILES = 'abcdefgh';
const sqName = s => FILES[s & 7] + ((s >> 4) + 1);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DIRS = [, , [31, 33, 14, 18, -31, -33, -14, -18], [15, 17, -15, -17], [1, -1, 16, -16], [1, -1, 16, -16, 15, 17, -15, -17], [1, -1, 16, -16, 15, 17, -15, -17]];
// A move is one number: from, to, what a pawn becomes, and 1 double step, 2 en passant, 4 castling.
const mv = (f, t, p = 0, x = 0) => f | t << 7 | p << 14 | x << 17;
const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7, extra = m => m >> 17;

let seed = 37;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0 };
const Z1 = Int32Array.from({ length: 16 * 128 }, rnd), Z2 = Int32Array.from({ length: 16 * 128 }, rnd);
const ZC = Int32Array.from({ length: 32 }, rnd), ZE = Int32Array.from({ length: 256 }, rnd), ZS = [rnd(), rnd()];
const KEEP = new Uint8Array(128).fill(15); KEEP[0] = 13; KEEP[4] = 12; KEEP[7] = 14; KEEP[112] = 7; KEEP[116] = 3; KEEP[119] = 11;

class Pos {
  constructor(fen = START) {
    const [rows, s, c, e, h, n] = fen.split(' ');
    this.b = new Uint8Array(128); this.king = [0, 0]; this.h1 = this.h2 = 0; this.past = [];
    rows.split('/').forEach((row, i) => { let f = 0; for (const ch of row) if (ch > '0' && ch < '9') f += +ch; else this.put((7 - i) * 16 + f++, NAME.indexOf(ch.toUpperCase()) | (ch > 'Z' ? 8 : 0)) });
    this.side = s === 'w' ? 0 : 1;
    this.castle = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0);
    this.ep = e === '-' ? 127 : (e.charCodeAt(1) - 49) * 16 + e.charCodeAt(0) - 97;
    this.half = +h || 0; this.full = +n || 1;
    if (this.side) { this.h1 ^= ZS[0]; this.h2 ^= ZS[1] }
    this.rest();
  }
  put(s, p) { this.b[s] = p; this.h1 ^= Z1[p << 7 | s]; this.h2 ^= Z2[p << 7 | s]; if ((p & 7) === 6) this.king[p >> 3] = s }
  lift(s) { const p = this.b[s]; this.b[s] = 0; this.h1 ^= Z1[p << 7 | s]; this.h2 ^= Z2[p << 7 | s]; return p }
  rest() { this.h1 ^= ZC[this.castle] ^ ZE[this.ep]; this.h2 ^= ZC[16 + this.castle] ^ ZE[128 + this.ep] }
  hit(s, by) { // is square s attacked by that side
    const b = this.b, c = by << 3, d = by ? 1 : -1;
    for (const o of [15, 17]) { const t = s + d * o; if (!(t & 136) && b[t] === (1 | c)) return true }
    for (const o of DIRS[2]) if (!(s + o & 136) && b[s + o] === (2 | c)) return true;
    for (let i = 0; i < 8; i++) {
      const o = DIRS[5][i]; let t = s + o, n = 1;
      while (!(t & 136)) { const p = b[t]; if (p) { if (p >> 3 === by) { const k = p & 7; if (k === 5 || k === (i < 4 ? 4 : 3) || n && k === 6) return true } break } t += o; n = 0 }
    }
    return false;
  }
  check() { return this.hit(this.king[this.side], this.side ^ 1) }
  gen(caps) {
    const b = this.b, us = this.side, out = [], fwd = us ? -16 : 16;
    const pawn = (f, t, x = 0) => { const r = t >> 4; if (r === 0 || r === 7) for (const p of caps ? [5] : [5, 4, 3, 2]) out.push(mv(f, t, p)); else out.push(mv(f, t, 0, x)) };
    for (let s = 0; s < 120; s++) {
      if (s & 136) { s += 7; continue }
      const p = b[s]; if (!p || p >> 3 !== us) continue;
      const k = p & 7;
      if (k === 1) {
        let t = s + fwd;
        if (!b[t]) { const r = t >> 4; if (!caps || r === 0 || r === 7) pawn(s, t); if (!caps && s >> 4 === (us ? 6 : 1) && !b[t + fwd]) out.push(mv(s, t + fwd, 0, 1)) }
        for (const o of [-1, 1]) { t = s + fwd + o; if (t & 136) continue; if (b[t] ? b[t] >> 3 !== us : t === this.ep) pawn(s, t, b[t] ? 0 : 2) }
      } else for (const o of DIRS[k]) {
        let t = s + o;
        while (!(t & 136)) { const q = b[t]; if (q) { if (q >> 3 !== us) out.push(mv(s, t)); break } if (!caps) out.push(mv(s, t)); if (k === 2 || k === 6) break; t += o }
      }
    }
    if (!caps) {
      const c = this.castle >> us * 2, k = us * 112 + 4;
      if (c & 3 && !this.hit(k, us ^ 1)) {
        if (c & 1 && !b[k + 1] && !b[k + 2] && !this.hit(k + 1, us ^ 1)) out.push(mv(k, k + 2, 0, 4));
        if (c & 2 && !b[k - 1] && !b[k - 2] && !b[k - 3] && !this.hit(k - 1, us ^ 1)) out.push(mv(k, k - 2, 0, 4));
      }
    }
    return out;
  }
  make(m) { // false, and nothing changed, if it leaves your own king in check
    const f = to(m), s = from(m), x = extra(m), us = this.side, u = { m, h1: this.h1, h2: this.h2, castle: this.castle, ep: this.ep, half: this.half, got: 0, at: f };
    this.past.push(u); this.rest();
    if (x === 2) u.at = f + (us ? 16 : -16);
    if (this.b[u.at] && u.at !== s) u.got = this.lift(u.at);
    const p = this.lift(s); this.put(f, promo(m) ? promo(m) | us << 3 : p);
    if (x === 4) { const r = f > s; this.put(r ? f - 1 : f + 1, this.lift(r ? f + 1 : f - 2)) }
    this.castle &= KEEP[s] & KEEP[f];
    // Only counts as en passant if a pawn is there and free to take it, so repeated positions compare equal.
    this.ep = 127; if (x === 1) for (const o of [-1, 1]) {
      const b = this.b, q = 1 | (us ^ 1) << 3, e = s + f >> 1; if (f + o & 136 || b[f + o] !== q) continue;
      b[f + o] = b[f] = 0; b[e] = q; if (!this.hit(this.king[us ^ 1], us)) this.ep = e; b[f + o] = q; b[f] = p; b[e] = 0;
    }
    this.half = u.got || (p & 7) === 1 ? 0 : this.half + 1; this.full += us; this.side ^= 1;
    this.h1 ^= ZS[0]; this.h2 ^= ZS[1]; this.rest();
    if (this.hit(this.king[us], us ^ 1)) { this.undo(); return false }
    return true;
  }
  undo() {
    const u = this.past.pop(), m = u.m, f = to(m), s = from(m); this.side ^= 1; const us = this.side; this.full -= us;
    const p = this.lift(f); this.put(s, promo(m) ? 1 | us << 3 : p);
    if (extra(m) === 4) { const r = f > s; this.put(r ? f + 1 : f - 2, this.lift(r ? f - 1 : f + 1)) }
    if (u.got) this.put(u.at, u.got);
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.h1 = u.h1; this.h2 = u.h2;
  }
  pass() { this.past.push({ h1: this.h1, h2: this.h2, ep: this.ep, half: this.half }); this.rest(); this.ep = 127; this.half = 0; this.side ^= 1; this.h1 ^= ZS[0]; this.h2 ^= ZS[1]; this.rest() }
  unpass() { const u = this.past.pop(); this.side ^= 1; this.ep = u.ep; this.half = u.half; this.h1 = u.h1; this.h2 = u.h2 }
  legal() { return this.gen().filter(m => this.make(m) && (this.undo(), true)) }
  seen() { let n = 1; const L = this.past.length; for (let i = L - 2; i >= 0 && i >= L - this.half; i -= 2) if (this.past[i].h1 === this.h1 && this.past[i].h2 === this.h2) n++; return n }
  bare() { // too little left for anyone to mate
    let n = 0, colors = 0;
    for (let s = 0; s < 120; s++) { if (s & 136) continue; const k = this.b[s] & 7; if (!k || k === 6) continue; if (k === 1 || k > 3) return false; n++; colors |= k === 2 ? 4 : 1 << ((s >> 4) + s & 1) }
    return n < 2 || colors === 1 || colors === 2;
  }
  // How the game ended, or null: w is 0 white, 1 black, 2 nobody
  over() {
    if (!this.legal().length) return this.check() ? { w: this.side ^ 1, how: 'checkmate' } : { w: 2, how: 'stalemate' };
    if (this.bare()) return { w: 2, how: 'too few pieces' };
    if (this.half >= 100) return { w: 2, how: 'fifty quiet moves' };
    if (this.seen() >= 3) return { w: 2, how: 'repetition' };
    return null;
  }
  san(m) {
    const p = this.b[from(m)] & 7, cap = this.b[to(m)] || extra(m) === 2; let s;
    if (extra(m) === 4) s = to(m) > from(m) ? 'O-O' : 'O-O-O';
    else if (p === 1) s = (cap ? FILES[from(m) & 7] + 'x' : '') + sqName(to(m)) + (promo(m) ? '=' + NAME[promo(m)] : '');
    else {
      const same = this.legal().filter(o => to(o) === to(m) && from(o) !== from(m) && (this.b[from(o)] & 7) === p), n = sqName(from(m)); let d = '';
      if (same.length) d = !same.some(o => (from(o) & 7) === (from(m) & 7)) ? n[0] : !same.some(o => from(o) >> 4 === from(m) >> 4) ? n[1] : n;
      s = NAME[p] + d + (cap ? 'x' : '') + sqName(to(m));
    }
    this.make(m); if (this.check()) s += this.legal().length ? '+' : '#'; this.undo();
    return s;
  }
  find(san) { const c = s => s.replace(/[+#]/g, ''); return this.legal().find(m => c(this.san(m)) === c(san)) }
  key() { return this.h1 + ':' + this.h2 }
}

/* ---------- the engine ---------- */
const VAL = [0, 100, 320, 330, 500, 900, 0];
// Michniewski's simplified piece tables, from White's side with the eighth rank first
const T = s => s.trim().split(/\s+/).map(Number);
const TAB = [, T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0`),
  T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50`),
  T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20`),
  T(`0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0`),
  T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20`),
  T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20`),
  T(`-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50`)];
const PST = new Int16Array(16 * 128), KEND = new Int16Array(16 * 128);
for (let s = 0; s < 120; s++) if (!(s & 136)) for (let k = 1; k < 7; k++) for (const c of [0, 1]) { const i = (c ? s >> 4 : 7 - (s >> 4)) * 8 + (s & 7); PST[(k | c << 3) << 7 | s] = VAL[k] + TAB[k][i]; if (k === 6) KEND[(k | c << 3) << 7 | s] = TAB[7][i] }
const PASSED = [0, 5, 10, 20, 40, 70, 120, 0], PHASE = [0, 0, 1, 1, 2, 4, 0];

function evaluate(P) {
  const b = P.b; let score = 0, phase = 0; const bish = [0, 0], front = [new Int8Array(10).fill(-1), new Int8Array(10).fill(-1)], pawns = [], rooks = [];
  for (let s = 0; s < 120; s++) {
    if (s & 136) { s += 7; continue }
    const p = b[s]; if (!p) continue;
    const c = p >> 3, k = p & 7, g = c ? -1 : 1;
    phase += PHASE[k]; if (k !== 6) score += g * PST[p << 7 | s];
    if (k === 1) { const r = c ? 7 - (s >> 4) : s >> 4, f = (s & 7) + 1; pawns.push(c, r, f); const own = front[c]; if (own[f] >= 0) score -= g * 12; if (r > own[f]) own[f] = r }
    else if (k === 3) bish[c]++;
    else if (k === 4) rooks.push(c, (s & 7) + 1);
    if (k === 3 || k === 4) { let n = 0; for (const o of DIRS[k]) { let t = s + o; while (!(t & 136)) { n++; if (b[t]) break; t += o } } score += g * n * 2 }
  }
  // furthest back pawn of the other side on a file, seen from ours
  const back = [new Int8Array(10).fill(9), new Int8Array(10).fill(9)];
  for (let i = 0; i < pawns.length; i += 3) back[pawns[i]][pawns[i + 2]] = Math.min(back[pawns[i]][pawns[i + 2]], pawns[i + 1]);
  for (let i = 0; i < pawns.length; i += 3) {
    const c = pawns[i], r = pawns[i + 1], f = pawns[i + 2], g = c ? -1 : 1, o = back[c ^ 1], ahead = x => o[x] < 9 && 7 - o[x] > r;
    if (!ahead(f) && !ahead(f - 1) && !ahead(f + 1)) score += g * PASSED[r];
    if (front[c][f - 1] < 0 && front[c][f + 1] < 0) score -= g * 12;
  }
  for (let i = 0; i < rooks.length; i += 2) if (front[rooks[i]][rooks[i + 1]] < 0) score += (rooks[i] ? -1 : 1) * (front[rooks[i] ^ 1][rooks[i + 1]] < 0 ? 20 : 10);
  if (bish[0] > 1) score += 30; if (bish[1] > 1) score -= 30;
  const mid = Math.min(24, phase) / 24, K = P.king, w = 6 << 7 | K[0], d = 14 << 7 | K[1];
  let kw = PST[w] * mid + KEND[w] * (1 - mid), kb = PST[d] * mid + KEND[d] * (1 - mid);
  // pawns in front of the king
  for (const c of [0, 1]) { let n = 0; for (const o of [15, 16, 17]) { const t = K[c] + (c ? -o : o); if (!(t & 136) && b[t] === (1 | c << 3)) n++ } if (c) kb += n * 9 * mid; else kw += n * 9 * mid }
  score += kw - kb;
  if (phase <= 6 && Math.abs(score) > 300) { // push the losing king to the edge and walk ours over
    const lose = score > 0 ? 1 : 0, a = K[lose], z = K[lose ^ 1], f = a & 7, r = a >> 4;
    score += (lose ? 1 : -1) * ((Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4)) * 8 + (14 - Math.abs(f - (z & 7)) - Math.abs(r - (z >> 4))) * 4);
  }
  return ((P.side ? -score : score) | 0) + 8;
}

const MATE = 30000, SIZE = 1 << 19, TK = new Int32Array(SIZE), TM = new Int32Array(SIZE), TS = new Int32Array(SIZE), HIST = new Int32Array(16 * 128);
let nodes, stop, killers, cap = Infinity;
const now = () => performance.now(), TIME = {};
function order(P, L, first, ply) {
  const b = P.b, k = killers[ply] || [], s = L.map(m => { const got = b[to(m)] & 7 || (extra(m) === 2 ? 1 : 0); return m === first ? 1e9 : got || promo(m) ? 1e8 + (VAL[got] + VAL[promo(m)]) * 10 - (b[from(m)] & 7) : m === k[0] ? 9e7 : m === k[1] ? 8e7 : HIST[b[from(m)] << 7 | to(m)] });
  return L.map((m, i) => i).sort((x, y) => s[y] - s[x]).map(i => L[i]);
}
function quiet(P, a, z, ply) {
  if (++nodes > cap || !(nodes & 1023) && now() > stop) throw TIME;
  const inCheck = P.check(); let best = -MATE + ply;
  if (!inCheck) { best = evaluate(P); if (best >= z) return best; if (best > a) a = best }
  if (ply > 60) return inCheck ? 0 : best;
  for (const m of order(P, P.gen(!inCheck), 0, 99)) {
    if (!inCheck && !promo(m) && best + VAL[P.b[to(m)] & 7 || 1] + 200 < a) continue;
    if (!P.make(m)) continue;
    const v = -quiet(P, -z, -a, ply + 1); P.undo();
    if (v > best) { best = v; if (v > a) a = v; if (v >= z) break }
  }
  return best;
}
function search(P, d, a, z, ply, nul) {
  if (ply && (P.half >= 100 || P.seen() > 1)) return 0;
  const inCheck = P.check(); if (inCheck) d++;
  if (d <= 0) return quiet(P, a, z, ply);
  if (++nodes > cap || !(nodes & 1023) && now() > stop) throw TIME;
  const i = P.h1 & SIZE - 1, a0 = a, pv = z - a > 1; let first = 0;
  if (TK[i] === P.h2) {
    first = TM[i]; const t = TS[i], v0 = (t >> 10) - 32000, td = t >> 2 & 255, fl = t & 3, v = v0 > 29000 ? v0 - ply : v0 < -29000 ? v0 + ply : v0;
    if (ply && !pv && td >= d && (fl === 0 || fl === 1 && v >= z || fl === 2 && v <= a)) return v;
  }
  if (nul && !pv && !inCheck && d > 2 && P.b.some(p => p >> 3 === P.side && (p & 7) > 1 && (p & 7) < 6) && evaluate(P) >= z) {
    P.pass(); const v = -search(P, d - 3, -z, -z + 1, ply + 1, false); P.unpass(); if (v >= z) return v > 29000 ? z : v;
  }
  let best = -MATE, move = 0, n = 0;
  for (const m of order(P, P.gen(), first, ply)) {
    const calm = !P.b[to(m)] && !promo(m), who = P.b[from(m)];
    if (!P.make(m)) continue;
    let v; n++;
    if (n === 1) v = -search(P, d - 1, -z, -a, ply + 1, true);
    else {
      const r = calm && n > 4 && d > 2 && !inCheck ? n > 12 ? 2 : 1 : 0;
      v = -search(P, d - 1 - r, -a - 1, -a, ply + 1, true);
      if (v > a && (r || v < z)) v = -search(P, d - 1, -z, -a, ply + 1, true);
    }
    P.undo();
    if (v > best) {
      best = v; move = m; if (v > a) a = v;
      if (v >= z) { if (calm) { const k = killers[ply] ||= []; if (k[0] !== m) { k[1] = k[0]; k[0] = m } HIST[who << 7 | to(m)] += d * d } break }
    }
  }
  if (!n) return inCheck ? -MATE + ply : 0;
  const s = best > 29000 ? best + ply : best < -29000 ? best - ply : best;
  TK[i] = P.h2; TM[i] = move; TS[i] = s + 32000 << 10 | Math.min(d, 255) << 2 | (best >= z ? 1 : best <= a0 ? 2 : 0);
  return best;
}
// The best move, looking no longer than ms and no deeper than depth, at most that many positions
function think(P, ms, depth = 40, most = Infinity) {
  nodes = 0; cap = most; killers = []; HIST.fill(0); const t0 = now(), L = P.past.length, all = P.legal(); stop = t0 + ms;
  let out = { move: all[0] || 0, score: 0, depth: 0 };
  for (let d = 1; d <= depth; d++) {
    try { const v = search(P, d, -MATE, MATE, 0, false), i = P.h1 & SIZE - 1; if (TK[i] === P.h2 && all.includes(TM[i])) out = { move: TM[i], score: v, depth: d } }
    catch (e) { if (e !== TIME) throw e; while (P.past.length > L) P.past.at(-1).m === undefined ? P.unpass() : P.undo(); break }
    if (Math.abs(out.score) > 29000 && d > 3 || all.length === 1 && d > 5 || now() - t0 > ms * .6) break;
  }
  return out;
}
// One opponent, any strength. Each rung misjudges moves by up to `slip` at a set depth, or searches a set number of positions,
// so it plays the same on any phone. Between two rungs it picks one per move, in proportion.
const RUNGS = [ // elo measured over about 400 games, against each other and against Stockfish 19 set to 1320, 1600, 2000 and 2300
  { elo: 100, depth: 1, slip: 600 }, { elo: 530, depth: 1, slip: 280 }, { elo: 890, depth: 1, slip: 130 }, { elo: 1350, depth: 2, slip: 90 }, { elo: 1540, depth: 2, slip: 35 },
  { elo: 1770, depth: 3, slip: 25 }, { elo: 1880, cap: 6000 }, { elo: 2170, cap: 30000 }, { elo: 2330, cap: 150000 }];
function rung(P, l) {
  if (l.cap) return think(P, 8000, 40, l.cap);
  nodes = 0; cap = Infinity; killers = []; HIST.fill(0); stop = now() + 4000; const L = P.past.length; let out = null;
  try {
    for (const m of P.legal()) {
      P.make(m); const v = P.over()?.w === 2 ? 0 : -search(P, l.depth - 1, -MATE, MATE, 1, true); P.undo();
      const s = v > 29000 ? v : v + (Math.random() + Math.random() - 1) * l.slip * 1.5; if (!out || s > out.s) out = { move: m, s, score: v };
    }
  } catch (e) { if (e !== TIME) throw e; while (P.past.length > L) P.past.at(-1).m === undefined ? P.unpass() : P.undo() }
  return out || think(P, 200);
}
function reply(P, elo) {
  let i = 0; while (i < RUNGS.length - 2 && RUNGS[i + 1].elo <= elo) i++;
  const f = (elo - RUNGS[i].elo) / (RUNGS[i + 1].elo - RUNGS[i].elo);
  return rung(P, RUNGS[Math.random() < f ? i + 1 : i]);
}
// Rubato: strength that bends with the game. Behind, you get an easier opponent; ahead, a harder one. Once you've clearly won it goes back to its own level, so a won game stays won.
const RUBATO = 500;
function rubato(P, base, bend = 0) {
  const lead = -think(P, 60).score;
  // It builds while the game leans one way, and lets go when the game is even or already yours
  bend = lead > 600 ? bend * .5 : Math.abs(lead) < 50 ? bend * .9 : Math.max(-RUBATO, Math.min(RUBATO * .6, bend + 130 * Math.tanh(lead / 200)));
  const at = Math.min(RUNGS.at(-1).elo, Math.max(RUNGS[0].elo, base + bend));
  return { ...reply(P, at), bend, at, lead };
}
if (typeof module !== 'undefined') module.exports = { rubato, Pos, think, reply, rung, RUNGS, evaluate, sqName, from, to, promo };
