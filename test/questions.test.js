// node test/questions.test.js
// Every spelling in questions.js must score at its own rarity, and so should one-letter typos of it.
globalThis.window = globalThis; require('../questions.js'); delete globalThis.window; require('../match.js');
let n = 0, bad = 0, typos = 0, hit = 0, wrong = new Set();
for (const q of COREYLION.questions) for (const p in q.answers) for (const e of q.answers[p]) for (const w of e.split('|').map(s => s.trim())) {
  n++; const r = Match.find(q.answers, w); if (r?.pts != p) { bad++; console.log(`${q.ask} "${w}" should be ${p}, got ${r?.pts} (${r?.name})`); }
  if (w.length < 5) continue;
  for (let i = 1; i < w.length; i++) for (const t of [w.slice(0, i) + w.slice(i + 1), w.slice(0, i) + w[i] + w.slice(i), w.slice(0, i - 1) + w[i] + w[i - 1] + w.slice(i + 1)]) {
    typos++; const g = Match.find(q.answers, t); if (g?.pts == p) hit++; else if (g?.pts) wrong.add(`"${t}" for "${w}" became ${g.name}`);
  }
}
console.log(`${n - bad}/${n} spellings correct, ${hit}/${typos} typos corrected (${(hit / typos * 100).toFixed(1)}%), ${wrong.size} went to another answer`);
[...wrong].slice(0, 25).forEach(w => console.log('  ' + w)); process.exitCode = bad ? 1 : 0;
