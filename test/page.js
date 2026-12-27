// The whole app in Node, with a page that isn't there: every element answers to anything and does nothing. Time runs as fast as the work allows.
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '..');
const scripts = () => [...fs.readFileSync(path.join(dir, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
function thing() {
  const own = {}, f = function () { }; return new Proxy(f, {
    get(_, k) { if (k in own) return own[k]; if (k === Symbol.toPrimitive) return () => 0; if (k === Symbol.iterator) return function* () { }; if (k === 'then') return undefined; if (['forEach', 'querySelectorAll', 'getAnimations'].includes(k)) return () => []; if (k === 'closest' || k === 'matches') return () => null; return own[k] = thing() },
    set(_, k, v) { own[k] = v; return true }, apply: () => thing(), construct: () => thing(), has: () => true,
  });
}
// store is what localStorage holds. Returns run(code), which sees everything the app does, and pass(ms), which lets that much of its time go by
function open(store = {}) {
  let clock = 0, id = 0, Q = []; const errors = [], els = {}, doc = thing();
  const el = q => els[q] ||= Object.assign(thing(), { hidden: false }); doc.querySelector = q => ['#pick', '.moves', '.tide', '.sea', '#studies', '#board .over'].includes(q) ? null : el(q); doc.querySelectorAll = () => []; doc.hidden = false; doc.createElement = () => thing();
  const c = { document: doc, console: { ...console, warn: e => errors.push(e) }, performance, URL, matchMedia: () => ({ matches: true, addEventListener() { } }), navigator: { userAgent: 'node', platform: '' }, location: { hostname: 'localhost' }, innerWidth: 400, innerHeight: 800,
    localStorage: { getItem: k => store[k] ?? null, setItem(k, v) { store[k] = String(v) } }, ResizeObserver: class { observe() { } }, MutationObserver: class { observe() { } }, getComputedStyle: () => ({}), addEventListener() { }, scrollTo() { }, requestAnimationFrame: () => 0, cancelAnimationFrame() { },
    setTimeout(f, ms = 0) { Q.push({ f, at: clock + (ms || 0), id: ++id }); return id }, clearTimeout(n) { Q = Q.filter(q => q.id !== n) } };
  c.window = c; c.globalThis = c; vm.createContext(c); for (const f of scripts().filter(f => f !== 'wash.js')) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, { filename: f });
  const pass = async (ms, until = () => false) => { const end = clock + ms; for (;;) { for (let i = 0; i < 30; i++) await null; if (until()) return true; Q.sort((a, b) => a.at - b.at || a.id - b.id); if (!Q.length || Q[0].at > end) { clock = end; return until() } const q = Q.shift(); clock = q.at; q.f(); if (!(q.id % 50)) await new Promise(setImmediate) } };
  return { run: s => vm.runInContext(s, c), pass, store, errors, els };
}
module.exports = { open, scripts, dir };
