/* Run: node tests/check.js. Checks the math against published values, and the course structure. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const M = require('../js/model.js');
const near = (a, b, e, m) => assert(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);

near(M.US_PER_NM, 12.36, 0.01, 'radar mile');
// Annex 10 Table A rows: [n, mode, interrogation, reply, vhf]
[[1, 'X', 1025, 962, null], [1, 'Y', 1025, 1088, null], [17, 'X', 1041, 978, 108.0], [17, 'Y', 1041, 1104, 108.05], [18, 'X', 1042, 979, 108.1], [59, 'X', 1083, 1020, 112.2], [60, 'X', 1084, 1021, null], [63, 'X', 1087, 1024, null], [64, 'X', 1088, 1151, null], [70, 'X', 1094, 1157, 112.3], [80, 'Y', 1104, 1041, 113.35], [126, 'X', 1150, 1213, 117.9], [126, 'Y', 1150, 1087, 117.95]]
  .forEach(([n, m, i, r, v]) => { const c = M.channel(n, m); assert.equal(c.interrogation, i); assert.equal(c.reply, r); v == null ? assert.equal(c.vhf, null) : near(c.vhf, v, 1e-6, n + m); });
for (let n = 1; n <= 126; n++) for (const m of 'XY') { const c = M.channel(n, m); assert(c.reply >= 962 && c.reply <= 1213); if (c.vhf) assert.deepEqual(M.fromVhf(+c.vhf.toFixed(2)), { n, mode: m }); }
assert.equal(M.channel(17, 'X').use, 'VOR'); assert.equal(M.channel(18, 'X').use, 'ILS localizer'); assert.equal(M.channel(56, 'Y').use, 'ILS localizer'); assert.equal(M.channel(57, 'X').use, 'VOR');
near(M.density(36, 130), -82.6, 0.1, 'density');
near(M.systemError(10), 0.197, 0.001, 'system error'); near(M.interrogatorLimit(68), 0.17, 0.001, 'crossover');
near(M.horizon(25, 10000), 129, 1, 'horizon');
near(M.load({ aircraft: 100, searchPct: 4, dead: 60 }).interrogations, 3000, 1, 'load'); near(M.load({ aircraft: 100, searchPct: 4, dead: 60 }).efficiency, 0.847, 0.002, 'eff');
near(M.dmeDme(50, 50, 30) / M.dmeDme(50, 50, 90), 2, 1e-9, 'geometry'); near(M.echoError(0, 0, 0), 0, 1e-6, 'no echo');
for (const r of [0.5, 1.4]) { let a = 0, b = 0; for (let t = -5; t < 0; t += 0.0005) { if (!a && M.edged(t, 3.5, r) >= 0.1) a = t; if (!b && M.edged(t, 3.5, r) >= 0.9) b = t; } near(b - a, r, 0.005, 'rise'); }
{ const lam = M.wavelengthFt(1088), th = Math.asin(lam / 60) * 180 / Math.PI; near(M.lobing(th, 30, 1088, 1), 0, 1e-9, 'null'); near(M.lobing(Math.asin(lam / 120) * 180 / Math.PI, 30, 1088, 1), 2, 1e-9, 'peak'); }

const used = new Set(), ids = new Set(); let questions = 0, longest = 0;
globalThis.DME.modules = [];
fs.readdirSync(path.join(root, 'js/content')).sort().forEach((f) => new Function('DME', fs.readFileSync(path.join(root, 'js/content', f), 'utf8'))(globalThis.DME));
const src = fs.readdirSync(path.join(root, 'js/diagrams')).map((f) => fs.readFileSync(path.join(root, 'js/diagrams', f), 'utf8')).join('\n');
const defined = [...src.matchAll(/DME\.diagrams\.(\w+) =/g)].map((m) => m[1]);
DME.modules.forEach((m) => {
  m.lessons.forEach((l) => { const id = m.id + '/' + l.id; assert(!ids.has(id)); ids.add(id); assert(l.minutes > 0); for (const x of l.html.matchAll(/data-diagram="(\w+)"/g)) { assert(defined.includes(x[1]), x[1]); used.add(x[1]); } });
  m.quiz.forEach((q) => { questions++; assert.equal(new Set(q.options).size, 4, q.q); assert(q.answer >= 0 && q.answer < 4 && q.explain, q.q); if (q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)) longest++; });
});
assert.deepEqual(defined.filter((d) => !used.has(d)), [], 'unused diagrams');
console.log(`OK: ${DME.modules.length} modules, ${ids.size} lessons, ${used.size} diagrams, ${questions} questions (correct option is the longest in ${longest})`);
