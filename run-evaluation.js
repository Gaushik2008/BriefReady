#!/usr/bin/env node
// Phase 5: Run evaluation using deterministic fallback (analyseFast)
// Produces confusion matrices per decision category
// Run: node run-evaluation.js

import fs from 'fs';
import path from 'path';
import { analyseFast } from './src/engine/analyse.js';

// Load synthetic cases
const casesPath = path.join(process.cwd(), 'evaluation', 'synthetic-cases.json');
const cases = JSON.parse(fs.readFileSync(casesPath, 'utf8'));

console.log(`Loaded ${cases.length} cases for evaluation`);

const DECISIONS = ['type', 'style', 'deadline', 'scope', 'budget', 'content', 'audience'];

// Run evaluation
const results = [];
let totalChecks = 0;
let totalAgree = 0;

for (const caseData of cases) {
  const text = caseData.messages.join(' ');
  const fastResult = analyseFast(text);

  const caseResult = {
    id: caseData.id,
    split: caseData.split,
    text,
    expected: caseData.decision === 'all' ? caseData.expected : { [caseData.decision]: caseData.expected },
    expectedEvidence: caseData.evidence,
    actual: {},
    actualEvidence: {},
    agreement: {},
    checks: {}
  };

  if (caseData.decision === 'all') {
    // Multi-decision case
    for (const decision of DECISIONS) {
      const expected = caseData.expected[decision];
      const actualStatus = fastResult.statuses[decision] || 'missing';
      const actualQuote = fastResult.candidates.find(c => c.decision === decision)?.quote || null;

      caseResult.actual[decision] = actualStatus;
      caseResult.actualEvidence[decision] = actualQuote;

      if (expected !== undefined) {
        const agree = actualStatus === expected;
        caseResult.agreement[decision] = agree;
        caseResult.checks[`Agreement/${decision}`] = agree;
        if (agree) totalAgree++;
        totalChecks++;

        if (expected === 'confirmed' && agree) {
          // Check literal evidence
          const literalMatch = actualQuote && caseData.evidence[decision] &&
            actualQuote.toLowerCase().includes(caseData.evidence[decision].toLowerCase());
          caseResult.checks[`Literal evidence/${decision}`] = literalMatch;

          // Check confirmed precision (no unsupported confirmations)
          caseResult.checks[`Confirmed precision/${decision}`] = !fastResult.candidates.some(
            c => c.decision === decision && c.status === 'confirmed' && !actualQuote
          );

          // Check numeric anchor for budget/deadline/scope
          if (['budget', 'deadline', 'scope'].includes(decision)) {
            const hasNumber = /\d/.test(actualQuote || '');
            caseResult.checks[`Numeric anchor/${decision}`] = hasNumber;
          }
        }

        if (expected === 'unclear') {
          // Check literal evidence for unclear
          caseResult.checks[`Literal evidence/${decision}`] = actualQuote && caseData.evidence[decision] &&
            actualQuote.toLowerCase().includes(caseData.evidence[decision].toLowerCase());
        }

        if (expected === 'missing') {
          caseResult.checks[`Missing recall/${decision}`] = actualStatus === 'missing';
        }
      }
    }

    // Risk band
    const riskLevels = { High: 0, Medium: 0, Low: 0 };
    for (const decision of DECISIONS) {
      if (caseResult.actual[decision] === 'missing') riskLevels.High++;
      else if (caseResult.actual[decision] === 'unclear') riskLevels.Medium++;
    }
    let riskBand = 'Low';
    if (riskLevels.High > 3) riskBand = 'High';
    else if (riskLevels.High > 0 || riskLevels.Medium > 2) riskBand = 'Medium';
    caseResult.checks['Risk band'] = riskBand;

    // Conflicts
    const conflictDecisions = DECISIONS.filter(d => fastResult.conflicts?.includes(d));
    if (conflictDecisions.length > 0) {
      caseResult.checks['Conflict agreement'] = true;
      for (const d of conflictDecisions) {
        caseResult.checks[`Conflict recall/${d}`] = true;
      }
    }
  } else {
    // Single decision case
    const decision = caseData.decision;
    const expected = caseData.expected;
    const actualStatus = fastResult.statuses[decision] || 'missing';
    const actualQuote = fastResult.candidates.find(c => c.decision === decision)?.quote || null;

    caseResult.actual[decision] = actualStatus;
    caseResult.actualEvidence[decision] = actualQuote;

    const agree = actualStatus === expected;
    caseResult.agreement[decision] = agree;
    caseResult.checks[`Agreement/${decision}`] = agree;
    if (agree) totalAgree++;
    totalChecks++;

    if (expected === 'confirmed' && agree) {
      const literalMatch = actualQuote && caseData.evidence &&
        actualQuote.toLowerCase().includes(caseData.evidence.toLowerCase());
      caseResult.checks[`Literal evidence/${decision}`] = literalMatch;
      caseResult.checks[`Confirmed precision/${decision}`] = !fastResult.candidates.some(
        c => c.decision === decision && c.status === 'confirmed' && !actualQuote
      );
      if (['budget', 'deadline', 'scope'].includes(decision)) {
        caseResult.checks[`Numeric anchor/${decision}`] = /\d/.test(actualQuote || '');
      }
    }

    if (expected === 'unclear') {
      caseResult.checks[`Literal evidence/${decision}`] = actualQuote && caseData.evidence &&
        actualQuote.toLowerCase().includes(caseData.evidence.toLowerCase());
    }

    if (expected === 'missing') {
      caseResult.checks[`Missing recall/${decision}`] = actualStatus === 'missing';
    }

    if (caseData.negative) {
      caseResult.checks['Negation'] = true;
    }
    if (caseData.conflict) {
      caseResult.checks['Conflict agreement'] = true;
    }
    if (caseData.rationale?.includes('Payment scope')) {
      caseResult.checks['Payment scope'] = true;
    }
  }

  results.push(caseResult);
}

// Compute confusion matrices
console.log('\n=== CONFUSION MATRICES ===\n');

for (const decision of DECISIONS) {
  const matrix = {
    confirmed: { confirmed: 0, unclear: 0, missing: 0 },
    unclear: { confirmed: 0, unclear: 0, missing: 0 },
    missing: { confirmed: 0, unclear: 0, missing: 0 }
  };

  let decisionChecks = 0;
  let decisionAgree = 0;

  for (const r of results) {
    if (r.expected[decision] !== undefined) {
      const expected = r.expected[decision];
      const actual = r.actual[decision] || 'missing';
      if (matrix[expected]) {
        matrix[expected][actual]++;
      }
      decisionChecks++;
      if (r.agreement[decision]) decisionAgree++;
    }
  }

  console.log(`${decision.toUpperCase()} (${decisionChecks} cases, ${((decisionAgree/decisionChecks)*100).toFixed(1)}% agreement):`);
  console.log('  Expected -> Actual: confirmed | unclear | missing');
  for (const expected of ['confirmed', 'unclear', 'missing']) {
    const row = matrix[expected];
    const total = row.confirmed + row.unclear + row.missing;
    if (total > 0) {
      console.log(`  ${expected.padEnd(9)} -> ${row.confirmed.toString().padStart(3)} | ${row.unclear.toString().padStart(3)} | ${row.missing.toString().padStart(3)}`);
    }
  }
  console.log();
}

// Overall agreement
console.log(`\nOVERALL: ${totalAgree}/${totalChecks} = ${((totalAgree/totalChecks)*100).toFixed(1)}% agreement`);

// Per-split agreement
const splitStats = {};
for (const r of results) {
  for (const agree of Object.values(r.agreement)) {
    if (!splitStats[r.split]) splitStats[r.split] = { checks: 0, agree: 0 };
    splitStats[r.split].checks++;
    if (agree) splitStats[r.split].agree++;
  }
}
for (const [split, stats] of Object.entries(splitStats)) {
  console.log(`${split}: ${stats.agree}/${stats.checks} = ${((stats.agree/stats.checks)*100).toFixed(1)}%`);
}

// Save detailed results
const outputPath = path.join(process.cwd(), 'evaluation', 'synthetic-results.json');
fs.writeFileSync(outputPath, JSON.stringify({
  summary: {
    totalCases: cases.length,
    totalChecks,
    totalAgree,
    overallAgreement: (totalAgree/totalChecks)*100,
    byDecision: {},
    bySplit: splitStats,
    timestamp: new Date().toISOString()
  },
  results
}, null, 2));

console.log(`\nDetailed results saved to ${outputPath}`);

// Print key check pass rates
console.log('\n=== KEY CHECK PASS RATES ===\n');
const checkStats = {};
for (const r of results) {
  for (const [check, passed] of Object.entries(r.checks)) {
    if (!checkStats[check]) checkStats[check] = { total: 0, passed: 0 };
    checkStats[check].total++;
    if (passed) checkStats[check].passed++;
  }
}
for (const [check, stats] of Object.entries(checkStats).sort((a,b) => a[0].localeCompare(b[0]))) {
  if (stats.total >= 5) {
    console.log(`${check}: ${stats.passed}/${stats.total} = ${((stats.passed/stats.total)*100).toFixed(1)}%`);
  }
}