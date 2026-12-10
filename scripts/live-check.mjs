// Runs the five reference requests against a deployed (or local) BriefReady and compares with the plan.
// Usage: node scripts/live-check.mjs https://<your-app>.vercel.app
import { readFileSync } from 'node:fs';
import { analyse } from '../src/engine/analyse.js';

const base = (process.argv[2] ?? '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) {
  console.error('Usage: node scripts/live-check.mjs https://<your-app>.vercel.app');
  process.exit(2);
}
const fixtures = JSON.parse(readFileSync(new URL('../tests/fixtures/requests.json', import.meta.url), 'utf8'));

let failures = 0;
console.log('#  expected C/U/M  risk | got C/U/M  risk | result');
for (const f of fixtures) {
  try {
    const r = await analyse(f.text, { endpoint: `${base}/api/extract` });
    const e = f.expected;
    const exp = `${e.confirmed}/${e.unclear}/${e.missing}`;
    const got = `${r.counts.confirmed}/${r.counts.unclear}/${r.counts.missing}`;
    const pass = exp === got && r.risk.score === e.risk && !r.notice;
    if (!pass) failures++;
    console.log(`${f.id}  ${exp.padEnd(14)} ${String(e.risk).padStart(3)} | ${got.padEnd(9)} ${String(r.risk.score).padStart(3)} | ${pass ? 'PASS' : r.notice ? 'AI UNAVAILABLE (rules only)' : 'DIFFERS'}${r.droppedCount ? ` (${r.droppedCount} dropped)` : ''}`);
    if (!pass && !r.notice) console.log('   ' + r.rows.map((x) => `${x.id}:${x.status}${x.quote ? `("${x.quote}")` : ''}`).join(' '));
  } catch (err) {
    failures++;
    console.log(`${f.id}  ERROR ${err.message}`);
  }
}
console.log(failures ? `\n${failures} of ${fixtures.length} need attention` : '\nAll five match the plan');
process.exit(failures ? 1 : 0);
