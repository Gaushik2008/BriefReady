import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { analyseFast } from '../src/engine/analyse.js';
import { detectProjectType } from '../src/engine/projectTypes.js';

const arg = name => {
  const equal = process.argv.find(value => value.startsWith(`${name}=`));
  const index = process.argv.indexOf(name);
  return equal ? equal.slice(name.length + 1) : index >= 0 ? process.argv[index + 1] : undefined;
};
const inputPath = fileURLToPath(new URL(arg('--dataset') ?? '../benchmark-1000-cases.json', import.meta.url));
const outputPath = fileURLToPath(new URL(arg('--output') ?? '../evaluation/frozen-1000-results.json', import.meta.url));
const adjudicationPath = arg('--adjudications');
const expectedCases = Number(arg('--expected-cases') ?? 1000);
const dataset = JSON.parse(await readFile(inputPath, 'utf8'));
const adjudications = adjudicationPath ? JSON.parse(await readFile(fileURLToPath(new URL(adjudicationPath, import.meta.url)), 'utf8')) : null;
const cases = dataset.cases.map(item => {
  const adjustment = adjudications?.cases?.[item.id];
  return adjustment ? { ...item, expected: { ...item.expected, ...adjustment.expected,
    decisions: { ...item.expected.decisions, ...adjustment.expected?.decisions } } } : item;
});
assert.ok(Number.isInteger(expectedCases) && expectedCases > 0, 'Expected case count must be a positive integer');
assert.equal(cases.length, expectedCases, `Dataset must contain exactly ${expectedCases} cases`);
assert.equal(new Set(cases.map(({ id }) => id)).size, cases.length, 'Case IDs must be unique');

const totals = { checks: 0, passed: 0, failedRequests: 0 };
const byCategory = {};
const failedAssertions = {};
const failures = [];
const fraction = (n, d) => d ? Number((n / d).toFixed(6)) : null;

for (const item of cases) {
  const expected = item.expected;
  const checks = [];
  let result;
  let error = null;
  try {
    result = analyseFast(item.text);
  } catch (e) {
    error = e.message;
  }
  checks.push(['error', error === (expected.error ?? null)]);
  if (result) {
    checks.push(['projectType', (detectProjectType(item.text)?.id ?? null) === expected.projectType]);
    for (const [id, status] of Object.entries(expected.decisions ?? {})) {
      checks.push([`status/${id}`, result.statuses[id] === status]);
    }
    if (expected.risk) {
      checks.push(['risk/score', result.risk.score === expected.risk.score]);
      checks.push(['risk/band', result.risk.band === expected.risk.band]);
    }
    for (const [id, rawAnchors] of Object.entries(expected.anchors ?? {})) {
      const quotes = result.candidates.filter((candidate) => candidate.category === id).map(({ quote }) => quote.toLowerCase());
      for (const anchor of Array.isArray(rawAnchors) ? rawAnchors : [rawAnchors]) {
        checks.push([`anchor/${id}`, quotes.some((quote) => quote.includes(String(anchor).toLowerCase()))]);
      }
    }
  }

  const failed = checks.filter(([, pass]) => !pass).map(([check]) => check);
  totals.checks += checks.length;
  totals.passed += checks.length - failed.length;
  if (failed.length) {
    totals.failedRequests++;
    for (const check of failed) failedAssertions[check] = (failedAssertions[check] ?? 0) + 1;
    failures.push({
      id: item.id,
      category: item.category,
      text: item.text,
      expected,
      actual: result ? {
        projectType: detectProjectType(item.text)?.id ?? null,
        statuses: result.statuses,
        risk: result.risk,
        quotes: Object.fromEntries(result.rows.map(({ id, quote }) => [id, quote])),
        evidenceQuotes: Object.fromEntries([...new Set(result.candidates.map(({ category }) => category))].map((id) => [id, result.candidates.filter(({ category }) => category === id).map(({ quote }) => quote)])),
      } : { error },
      failedAssertions: failed,
    });
  }

  const category = byCategory[item.category] ??= { requests: 0, checks: 0, passed: 0, failedRequests: 0 };
  category.requests++;
  category.checks += checks.length;
  category.passed += checks.length - failed.length;
  category.failedRequests += Number(Boolean(failed.length));
}

const report = {
  benchmark: dataset.benchmark,
  datasetSchema: dataset.schema,
  frozenAgainstCommit: dataset.targetCommit,
  methodology: adjudications
    ? `Deterministic offline engine; applies ${adjudications.version} semantic adjudications without altering frozen input. ${adjudications.provenance}`
    : 'Deterministic offline engine; assertion agreement and request-level pass rate are reported separately. Synthetic expectations are not human validation.',
  uniqueRequests: cases.length,
  assertionAccuracy: { ...totals, failedAssertions: totals.checks - totals.passed, fraction: fraction(totals.passed, totals.checks) },
  requestAccuracy: { passed: cases.length - totals.failedRequests, failed: totals.failedRequests, total: cases.length, fraction: fraction(cases.length - totals.failedRequests, cases.length) },
  byCategory: Object.fromEntries(Object.entries(byCategory).map(([name, value]) => [name, {
    ...value,
    assertionAccuracy: fraction(value.passed, value.checks),
    requestAccuracy: fraction(value.requests - value.failedRequests, value.requests),
  }])),
  failedAssertions,
  failures,
};

await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({
  benchmark: report.benchmark,
  requests: report.uniqueRequests,
  assertions: report.assertionAccuracy.checks,
  passedAssertions: report.assertionAccuracy.passed,
  failedAssertions: report.assertionAccuracy.failedAssertions,
  assertionAccuracy: fraction(report.assertionAccuracy.passed, report.assertionAccuracy.checks),
  passedRequests: report.requestAccuracy.passed,
  failedRequests: report.requestAccuracy.failed,
  requestAccuracy: report.requestAccuracy.fraction,
  failedAssertionsByType: report.failedAssertions,
  report: outputPath.slice(process.cwd().length + 1),
}, null, 2));

if (report.assertionAccuracy.fraction < 0.99) process.exitCode = 1;
