import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { labelRequest } from '../src/engine/labeller.js';
import { analyseFast } from '../src/engine/analyse.js';
import { createLoop, applyReply, currentRows, toggleChange, scopeState } from '../src/engine/replyLoop.js';
import { classifyScope } from '../src/engine/scopeCreep.js';
import { validateQuote } from '../src/engine/validator.js';
import { DECISIONS } from '../src/engine/checklist.js';
import { computeRisk } from '../src/engine/risk.js';

const path = fileURLToPath(new URL('../evaluation/round2-reviewed-cases.json', import.meta.url));
const set = JSON.parse(await readFile(path, 'utf8'));
const requests = set.cases.filter((item) => item.kind === 'request');
const totals = { compared: 0, matches: 0, expectedConfirmed: 0, actualConfirmed: 0, correctConfirmed: 0, validEvidence: 0, evidenceChecked: 0, riskBandMatches: 0, casesWithDifferences: 0 };
const perCategory = Object.fromEntries(DECISIONS.map(({ id }) => [id, { compared: 0, matches: 0 }]));
const differences = [];

for (const item of requests) {
  const result = labelRequest(item.input, item.proposals.map((proposal) => ({ ...proposal, source: 'llm' })));
  const expected = Object.fromEntries(DECISIONS.map(({ id }) => [id, item.expected[id] ?? 'missing']));
  const caseDifferences = [];
  for (const { id } of DECISIONS) {
    const actual = result.statuses[id];
    totals.compared++;
    perCategory[id].compared++;
    if (actual === expected[id]) {
      totals.matches++;
      perCategory[id].matches++;
    } else caseDifferences.push(`${id}: expected ${expected[id]}, received ${actual}`);
    if (expected[id] === 'confirmed') {
      totals.expectedConfirmed++;
      if (actual === 'confirmed') totals.correctConfirmed++;
    }
    if (actual === 'confirmed') totals.actualConfirmed++;
    const row = result.rows.find((entry) => entry.id === id);
    if (item.evidence?.[id]) {
      totals.evidenceChecked++;
      if (row.quote && validateQuote(row.quote, item.input).valid) totals.validEvidence++;
      else caseDifferences.push(`${id}: output evidence quote is invalid or missing`);
    }
  }
  const expectedRisk = computeRisk(expected);
  if (result.risk.band === expectedRisk.band) totals.riskBandMatches++;
  else caseDifferences.push(`risk band: expected ${expectedRisk.band}, received ${result.risk.band}`);
  if (caseDifferences.length) {
    totals.casesWithDifferences++;
    differences.push({ id: item.id, differences: caseDifferences });
  }
}

const scopeResults = [];
for (const item of set.cases.filter((entry) => entry.kind === 'scope')) {
  const actual = Object.fromEntries(classifyScope(item.input, []).map(({ id, kind }) => [id, kind]));
  const ids = new Set([...Object.keys(actual), ...Object.keys(item.expectedScope)]);
  const mismatches = [...ids].filter((id) => actual[id] !== (item.expectedScope[id] ?? 'absent'));
  scopeResults.push({ id: item.id, passed: mismatches.length === 0, mismatches: mismatches.map((id) => `${id}: expected ${item.expectedScope[id] ?? 'absent'}, received ${actual[id] ?? 'absent'}`) });
}

const replyResults = [];
for (const item of set.cases.filter((entry) => entry.kind === 'reply')) {
  const start = analyseFast(item.original);
  const reply = analyseFast(item.reply);
  let loop = applyReply(createLoop(start.rows, item.original), item.reply, reply.rows);
  const actual = Object.fromEntries(currentRows(loop).map(({ id, status }) => [id, status]));
  const changed = loop.changes.find((change) => change.decision === 'budget');
  const beforeUndo = actual.budget === item.expected.budget && Boolean(changed);
  if (changed) loop = toggleChange(loop, changed.id);
  const undoRestored = currentRows(loop).find(({ id }) => id === 'budget')?.status === 'confirmed';
  const passed = beforeUndo && undoRestored && scopeState(loop).newScope.length === 0;
  replyResults.push({ id: item.id, passed, actual: actual.budget, undoRestored });
}

const unsupportedResults = set.cases.filter((item) => item.kind === 'unsupported').map((item) => {
  const result = labelRequest(item.input, [{ ...item.proposal, source: 'llm' }]);
  return { id: item.id, passed: result.droppedCount > 0, droppedCount: result.droppedCount };
});

const fraction = (value, total) => total ? Number((value / total).toFixed(4)) : null;
const report = {
  version: set.version,
  labelProvenance: set.labelProvenance,
  methodology: 'Deterministic engine plus supplied, evidence-quoted model-proposal fixtures. No live AI provider calls. Agent-reviewed expected outcomes are not human-reviewed ground truth; results measure agreement with this small reviewed set only.',
  requestCases: requests.length,
  overallStatusAgreement: { matches: totals.matches, compared: totals.compared, fraction: fraction(totals.matches, totals.compared) },
  perCategory: Object.fromEntries(Object.entries(perCategory).map(([id, x]) => [id, { ...x, fraction: fraction(x.matches, x.compared) }])),
  confirmedRequirementPrecisionAgainstReviewedLabels: { correctConfirmed: totals.correctConfirmed, actualConfirmed: totals.actualConfirmed, fraction: fraction(totals.correctConfirmed, totals.actualConfirmed) },
  expectedConfirmedCount: totals.expectedConfirmed,
  evidenceQuoteValidity: { valid: totals.validEvidence, checked: totals.evidenceChecked, fraction: fraction(totals.validEvidence, totals.evidenceChecked) },
  riskBandAgreement: { matches: totals.riskBandMatches, compared: requests.length },
  casesWithDifferences: totals.casesWithDifferences,
  scopeCases: scopeResults,
  replyCases: replyResults,
  unsupportedProposalCases: unsupportedResults,
  differences,
};
console.log(JSON.stringify(report, null, 2));
await writeFile(new URL('../evaluation/round2-results.json', import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
if (report.casesWithDifferences || scopeResults.some((item) => !item.passed) || replyResults.some((item) => !item.passed) || unsupportedResults.some((item) => !item.passed)) process.exitCode = 1;
