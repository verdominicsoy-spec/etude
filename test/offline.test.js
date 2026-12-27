// What's kept for offline is exactly what the app is made of
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { dir } = require('./page.js');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8'), kept = [...read('sw.js').match(/const F=\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
test('every file kept for offline exists', () => { for (const f of kept) assert.ok(f === './' || fs.existsSync(path.join(dir, f)), f); assert.equal(new Set(kept).size, kept.length); assert.equal(kept[0], './', 'written last, to mark a whole copy') });
test('every file the app loads is kept', () => {
  const html = read('index.html'), used = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]); used.push(...JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src));
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'sw.js')) { assert.ok(kept.includes(f), f); used.push(...[...read(f).matchAll(/(?:new Worker|importScripts|register)\('([^']+)'/g)].map(m => m[1])) }
  used.push(...[...read('style.css').matchAll(/url\(["']?([^)"'#]+)/g)].map(m => m[1])); for (const f of used) assert.ok(f === 'sw.js' || kept.includes(f), f); assert.ok(used.length > 15);
});
test('the tests stay out of the app', () => { assert.ok(!kept.some(f => /test/.test(f))); assert.ok(!/test\//.test(read('index.html'))) });
test('the version on the title screen is the newest', () => { const LOG = new Function(read('news.js') + ';return LOG')(), n = v => v.split('.').reduce((a, x, i) => a + x / 1000 ** i, 0); assert.equal(n(LOG[0][0]), Math.max(...LOG.map(l => n(l[0])))); for (const [v, t, l] of LOG) assert.ok(v && t && l.length) });
