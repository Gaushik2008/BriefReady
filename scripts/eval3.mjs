import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const baseline = '52148e5';
const cases = JSON.parse(await readFile('evaluation/round3-cases.json'));
const weights = {type:1, style:1, deadline:3, scope:3, budget:3, content:2, audience:2};
assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
assert.ok(cases.length >= 50);
for (const c of cases) {
  assert.ok(c.rationale && c.reviewer === 'agent-reviewed');
  const quotes = c.decision === 'all' ? Object.values(c.evidence ?? {}) : [c.evidence];
  for (const q of quotes) if (q) assert.ok(c.messages.some(m => m.includes(q)), c.id);
}

function band(expected) {
  const points = Object.entries(weights).reduce((n,[id,w]) =>
    n + w * ({ confirmed:0, unclear:0.5, missing:1 }[expected[id] ?? 'missing']), 0);
  const score = Math.round(points * 100 / 15);
  return score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High';
}

async function run(root) {
  const load = name => import(pathToFileURL(join(root,'src/engine',name+'.js')));
  const { analyseFast } = await load('analyse');
  const { labelRequest } = await load('labeller');
  const { createLoop, applyReply, currentRows } = await load('replyLoop');
  const { classifyScope } = await load('scopeCreep');
  const { internalConflicts } = await load('conflicts');
  return cases.map(c => {
    const started = performance.now();
    const [input,...replies] = c.messages;
    const initial = c.proposal ? labelRequest(input,[{
      decision:c.decision, quote:c.proposal, status:'confirmed', source:'llm'
    }]) : analyseFast(input);
    let loop = createLoop(initial.rows,input);
    for (const message of replies) loop = applyReply(loop,message,analyseFast(message).rows);
    const rows = currentRows(loop);
    const conflicts = [...internalConflicts(input),...loop.conflicts].map(x => x.decision);
    const scope = c.decision === 'payments' && classifyScope(input,[]).find(x => x.id === 'payments');
    const ms = performance.now() - started;
    const checks = {};
    const check = (key,pass) => { checks[key] = Boolean(pass); };
    if (c.decision === 'payments') {
      check('Payment scope',scope?.kind === c.expected);
    } else {
      if (c.decision === 'all') check('Risk band',initial.risk.band === band(c.expected));
      else check('Conflict agreement',conflicts.includes(c.decision) === Boolean(c.conflict));
      if (c.conflict) check('Conflict recall',conflicts.includes(c.decision));
      for (const id of c.decision === 'all' ? Object.keys(weights) : [c.decision]) {
        const expected = c.decision === 'all' ? c.expected[id] ?? 'missing' : c.expected;
        const anchor = c.decision === 'all' ? c.evidence?.[id] : c.evidence;
        const {status,quote} = rows.find(r => r.id === id);
        const valid = quote && c.messages.some(m => m.includes(quote));
        const supported = valid && anchor && quote.includes(anchor);
        check('Agreement/'+id,status === expected);
        if (expected === 'missing') check('Missing recall/'+id,status === 'missing');
        if (status !== 'missing') check('Literal evidence/'+id,valid);
        if (status === 'confirmed') {
          check('Confirmed precision/'+id,expected === 'confirmed' && supported);
          check('Unsupported confirmations/'+id,expected !== 'confirmed' || !supported);
        }
        if (/\d/.test(anchor ?? '')) check('Numeric anchor/'+id,supported);
      }
    }
    if (c.negative) check('Negation',checks['Payment scope'] ?? checks['Agreement/'+c.decision]);
    return {id:c.id,split:c.split,ms,checks,conflicts,scope:scope?.kind,
      risk:c.decision === 'all' ? initial.risk.band : undefined,
      rows:rows.filter(r => c.decision === 'all' || r.id === c.decision).map(({id,status,quote}) => ({id,status,quote}))};
  });
}

function summary(results) {
  const totals = {};
  for (const {checks} of results) for (const [key,pass] of Object.entries(checks)) {
    const [metric,id] = key.split('/');
    for (const label of metric === 'Agreement' ? [metric,id] : [metric]) {
      const pair = totals[label] ??= [0,0];
      pair[0] += Number(pass);
      pair[1]++;
    }
  }
  const times = results.map(r => r.ms).sort((a,b) => a-b);
  return {...Object.fromEntries(Object.entries(totals).map(([k,v]) => [k,v.join('/')])),
    'Median ms':times[Math.floor(times.length/2)].toFixed(3)};
}

const temp = await mkdtemp(join(tmpdir(),'briefready-eval-'));
try {
  const archive = execFileSync('git',['archive',baseline,'src/engine','package.json']);
  execFileSync('tar',['-xf','-','-C',temp],{input:archive});
  const engines = [await run(temp),await run(process.cwd())];
  const columns = ['development','held-out'].flatMap(split =>
    engines.map(rows => summary(rows.filter(r => r.split === split))));
  const metrics = [...new Set(columns.flatMap(Object.keys))];
  const table = metrics.map(k => '| '+[k,...columns.map(col => col[k] ?? '—')].join(' | ')+' |').join('\n');
  await writeFile('evaluation/round3-results.json', JSON.stringify({baseline,node:process.version,
    round2:engines[0],round3:engines[1]},null,2)+'\n');
  const changes = engines[1].flatMap((row,i) => row.rows.flatMap(({id,status}) => {
    const before = engines[0][i].rows.find(r => r.id === id).status;
    return before === status ? [] : [row.id+' '+id+' changed from '+before+' to '+status+'.'];
  }));
  const report = `# Round 3 evaluation

Run \`node scripts/eval3.mjs\` from the repository root with Node, Git and tar. The runner extracts 52148e5 to a temporary directory and compares it with the current working tree in one process. Per-case predictions, quotes, conflicts, timings and checks are in [results](evaluation/round3-results.json).

The [66 synthetic cases](evaluation/round3-cases.json) have agent-reviewed labels. Human validation remains outstanding. Every fourth case was reserved before execution (50 development, 16 held out). Both splits are now public. Engineers inspected first-run errors during stabilization. Subsequent results on the original held-out cases are regression measurements and require fresh independent validation. Repeated patterns and small denominators limit generalization.

| Measure | Dev R2 | Dev R3 | Held out R2 | Held out R3 |
|---|---:|---:|---:|---:|
${table}

${changes.join(' ') || 'No scored category changed classification.'}

Counts show matching checks over eligible checks except unsupported confirmations, where lower is better. A dash means no eligible observations. Most cases score only the named category after the final turn. Six whole requests score all seven categories with omitted labels treated as missing and independent weighted risk bands. Payment cases score scope disposition separately. Pending conflicts retain the previous value. Conflict agreement includes negatives and recall covers labeled positives.

Literal evidence requires a contiguous quote in a source message. Precision requires both the confirmed label and the expected literal anchor. Unsupported counts are the complement, a conservative proxy that can penalize equivalent wording. Numeric checks require the entire digit-bearing anchor even for unclear labels and count omissions as failures. Negation checks score the specified classification or scope disposition.

Both runs use local analysis with identical inputs. Proposal cases supply synthetic model candidates directly to the labeller. No live AI availability or network latency was measured. Median local wall time includes extraction, reply processing and conflict checks, excludes imports and scoring, and varies with warmup and run order. Node ${process.version}. Differences warrant review before changing labels.
`;
  await writeFile('ROUND3_EVALUATION_REPORT.md',report);
  console.log(table);
} finally {
  await rm(temp,{recursive:true,force:true});
}
