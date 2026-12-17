#!/usr/bin/env node
// Phase 7: Feasibility Engine Excellence
// Audits plan.js estimation logic, calibrates parameters, tests scenarios
// Run: node phase7-feasibility.js

import fs from 'fs';
import path from 'path';
import { analyseFast } from './src/engine/analyse.js';
import { labelRequest } from './src/engine/labeller.js';
import { keywordExtract } from './src/engine/keywords.js';
import { vagueItems } from './src/engine/vague.js';
import { detectProjectType } from './src/engine/projectTypes.js';
import { estimate } from './src/plan.js';

function keywordItems(text) {
  const items = [...vagueItems(text), ...keywordExtract(text)];
  const t = detectProjectType(text);
  if (t && t.id !== 'ai' && t.id !== 'website') items.push({ decision: 'type', status: 'confirmed', quote: t.quote, source: 'keywords' });
  return items;
}

function getFullAnalysis(text) {
  const fast = analyseFast(text);
  const items = keywordItems(text);
  const labeled = labelRequest(text, items);
  return { ...fast, ...labeled };
}

// Test cases for feasibility calibration
const TEST_CASES = [
  // Simple projects
  {
    name: 'Simple landing page',
    input: 'Create a landing page for my course. Budget $2000. Launch in 2 weeks. Need hero, features, pricing, FAQ.',
    expectedType: 'landing',
    expectedComplexity: 'Low',
    expectedHoursRange: [20, 60],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Basic portfolio site',
    input: 'Build a portfolio for my studio. Budget $4000. Include 5 pages. We will provide all copy and images.',
    expectedType: 'portfolio',
    expectedComplexity: 'Low',
    expectedHoursRange: [20, 50],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Simple business website',
    input: 'Build a website for my café. Budget $3000. Launch in 3 weeks. Need 5 pages: home, about, menu, gallery, contact.',
    expectedType: 'website',
    expectedComplexity: 'Low',
    expectedHoursRange: [25, 60],
    settings: { rate: 50, team: 1, capacity: 6 }
  },

  // Medium projects
  {
    name: 'E-commerce store',
    input: 'Create an online store. Budget $8000. Need 10 pages. We will provide photos. Payments with Stripe. Shipping integration.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    expectedHoursRange: [60, 150],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'SaaS dashboard',
    input: 'Build a SaaS platform for logistics. Budget €20000. Launch in 3 months. Need user roles, dashboard, reports.',
    expectedType: 'saas',
    expectedComplexity: 'Moderate',
    expectedHoursRange: [80, 200],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Mobile app',
    input: 'We need a mobile app for nurses. Budget $15000. Launch in 2 months. Need iOS and Android.',
    expectedType: 'mobile',
    expectedComplexity: 'High',
    expectedHoursRange: [100, 250],
    settings: { rate: 50, team: 1, capacity: 6 }
  },

  // Complex projects
  {
    name: 'AI chatbot integration',
    input: 'Integrate AI into our existing workflow. Budget $25000. Need chatbot for customer support. Use OpenAI API.',
    expectedType: 'ai',
    expectedComplexity: 'High',
    expectedHoursRange: [80, 200],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Marketplace',
    input: 'Create a marketplace for vendors. Budget $50000. Multi-vendor. Payments. Shipping. Reviews.',
    expectedType: 'ecommerce',
    expectedComplexity: 'High',
    expectedHoursRange: [150, 400],
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'CRM with integrations',
    input: 'We need a CRM for our sales team. Budget $30000. Launch in 6 weeks. Integrate with Salesforce. Need login, dashboard, ticket system.',
    expectedType: 'saas',
    expectedComplexity: 'High',
    expectedHoursRange: [120, 300],
    settings: { rate: 50, team: 1, capacity: 6 }
  },

  // Vague/low-information projects
  {
    name: 'Vague website request',
    input: 'Build a modern website quickly.',
    expectedType: 'website',
    expectedComplexity: 'Low',
    expectedHoursRange: [16, 32], // base only
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Vague app request',
    input: 'Make an app for my business.',
    expectedType: 'unknown',
    expectedComplexity: 'Low',
    expectedHoursRange: [16, 32],
    settings: { rate: 50, team: 1, capacity: 6 }
  },

  // Scenario tests
  {
    name: 'E-commerce MVP scenario',
    input: 'Create an online store. Budget $8000. Need 10 pages. Payments with Stripe. Shipping.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    settings: { rate: 50, team: 1, capacity: 6, scenario: 'mvp' }
  },
  {
    name: 'E-commerce Full scenario',
    input: 'Create an online store. Budget $8000. Need 10 pages. Payments with Stripe. Shipping.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    settings: { rate: 50, team: 1, capacity: 6, scenario: 'full' }
  },
  {
    name: 'E-commerce Phased scenario',
    input: 'Create an online store. Budget $8000. Need 10 pages. Payments with Stripe. Shipping.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    settings: { rate: 50, team: 1, capacity: 6, scenario: 'phased' }
  },

  // Team size variations
  {
    name: 'E-commerce with 3-person team',
    input: 'Create an online store. Budget $8000. Need 10 pages. Payments with Stripe.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    settings: { rate: 50, team: 3, capacity: 6 }
  },
  {
    name: 'E-commerce with 5-person team',
    input: 'Create an online store. Budget $8000. Need 10 pages. Payments with Stripe.',
    expectedType: 'ecommerce',
    expectedComplexity: 'Moderate',
    settings: { rate: 50, team: 5, capacity: 6 }
  },

  // Budget/timeline constraint tests
  {
    name: 'Tight budget',
    input: 'Build a website. Budget $500. Launch in 4 weeks.',
    expectedType: 'website',
    expectedComplexity: 'Low',
    settings: { rate: 50, team: 1, capacity: 6, budget: 500 }
  },
  {
    name: 'Tight deadline',
    input: 'Build a website. Budget $5000. Launch in 3 days.',
    expectedType: 'website',
    expectedComplexity: 'Low',
    settings: { rate: 50, team: 1, capacity: 6, deadline: 3 }
  },

  // Feature-specific tests
  {
    name: 'Payments feature',
    input: 'Add payment integration to existing site. Budget $3000.',
    expectedType: 'unknown',
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Admin dashboard',
    input: 'Build admin dashboard for content management. Budget $5000.',
    expectedType: 'saas',
    settings: { rate: 50, team: 1, capacity: 6 }
  },
  {
    name: 'Multi-language',
    input: 'Build a website in 5 languages. Budget $10000.',
    expectedType: 'website',
    settings: { rate: 50, team: 1, capacity: 6 }
  },
];

function runFeasibilityAudit() {
  console.log('=== PHASE 7: FEASIBILITY ENGINE EXCELLENCE ===\n');

  const results = [];
  let totalPassed = 0;
  let totalTests = 0;

  for (const testCase of TEST_CASES) {
    totalTests++;
    console.log(`\n${'='.repeat(60)}`);
    console.log(`TEST: ${testCase.name}`);
    console.log(`Input: "${testCase.input}"`);
    console.log(`${'='.repeat(60)}`);

    // Get analysis
    const analysis = getFullAnalysis(testCase.input);

    // Run estimation
    const settings = testCase.settings || {};
    const estimation = estimate(analysis.candidates, null, settings);

    console.log(`Project Type: ${estimation.work.find(w => w.id === 'base')?.range ? 'detected' : 'unknown'}`);
    console.log(`Complexity: ${estimation.complexity}`);
    console.log(`Hours (low/high): ${estimation.hours[0]} / ${estimation.hours[1]}`);
    console.log(`Days (low/high): ${estimation.days[0]} / ${estimation.days[1]}`);
    console.log(`Cost (low/high): ${settings.currency || 'USD'} ${estimation.cost[0]} / ${estimation.cost[1]}`);
    console.log(`Budget Fit: ${estimation.budgetFit}`);
    console.log(`Timeline Fit: ${estimation.timelineFit}`);
    console.log(`Quote Ready: ${estimation.quoteReady}`);
    console.log(`Planning Risk: ${estimation.planningRisk}`);
    console.log(`Blockers (${estimation.blockers.length}): ${estimation.blockers.slice(0, 5).join('; ')}${estimation.blockers.length > 5 ? '...' : ''}`);
    console.log(`Dependencies: ${estimation.dependencies.join(', ')}`);
    console.log(`Pending: ${estimation.pending.join(', ')}`);
    console.log(`Recommendations: ${estimation.recommendations.slice(0, 3).join('; ')}`);

    // Active work items
    const activeWork = estimation.work.filter(w => w.included);
    console.log(`Active Work Items (${activeWork.length}):`);
    for (const w of activeWork) {
      console.log(`  - ${w.label} (${w.id}): ${w.range[0]}-${w.range[1]}h, priority: ${w.priority}, phase: ${w.phase}`);
    }

    // Validation checks
    const checks = [];

    // Check 1: Hours are positive and reasonable
    checks.push({
      name: 'Hours positive',
      pass: estimation.hours[0] > 0 && estimation.hours[1] > 0,
      details: `Low: ${estimation.hours[0]}, High: ${estimation.hours[1]}`
    });

    // Check 2: Low <= High
    checks.push({
      name: 'Low <= High',
      pass: estimation.hours[0] <= estimation.hours[1],
      details: `Low: ${estimation.hours[0]}, High: ${estimation.hours[1]}`
    });

    // Check 3: Complexity matches hours
    if (testCase.expectedComplexity) {
      const actualComplexity = estimation.complexity;
      checks.push({
        name: 'Complexity matches expected',
        pass: actualComplexity === testCase.expectedComplexity,
        details: `Expected: ${testCase.expectedComplexity}, Got: ${actualComplexity}`
      });
    }

    // Check 4: Hours in expected range
    if (testCase.expectedHoursRange) {
      const midHours = (estimation.hours[0] + estimation.hours[1]) / 2;
      checks.push({
        name: 'Hours in expected range',
        pass: midHours >= testCase.expectedHoursRange[0] && midHours <= testCase.expectedHoursRange[1],
        details: `Expected: ${testCase.expectedHoursRange[0]}-${testCase.expectedHoursRange[1]}, Got mid: ${Math.round(midHours)}`
      });
    }

    // Check 5: Project type detection
    if (testCase.expectedType) {
      const detectedType = detectProjectType(testCase.input)?.id || 'unknown';
      checks.push({
        name: 'Project type detection',
        pass: detectedType === testCase.expectedType,
        details: `Expected: ${testCase.expectedType}, Got: ${detectedType}`
      });
    }

    // Check 6: Budget fit logic
    if (settings.budget) {
      checks.push({
        name: 'Budget fit reflects constraint',
        pass: estimation.budgetFit === 'Shortfall' || estimation.budgetFit === 'At risk',
        details: `Budget: ${settings.budget}, Cost: ${estimation.cost[1]}, Fit: ${estimation.budgetFit}`
      });
    }

    // Check 7: Timeline fit logic
    if (settings.deadline) {
      checks.push({
        name: 'Timeline fit reflects constraint',
        pass: estimation.timelineFit === 'Shortfall' || estimation.timelineFit === 'At risk',
        details: `Deadline: ${settings.deadline} days, Days: ${estimation.days[1]}, Fit: ${estimation.timelineFit}`
      });
    }

    // Check 8: Scenario affects hours
    if (settings.scenario) {
      // Compare with base scenario
      const baseEstimation = estimate(analysis.candidates, null, { ...settings, scenario: 'full' });
      const scenarioHours = (estimation.hours[0] + estimation.hours[1]) / 2;
      const baseHours = (baseEstimation.hours[0] + baseEstimation.hours[1]) / 2;

      let expectedRelation;
      if (settings.scenario === 'mvp') expectedRelation = scenarioHours <= baseHours;
      else if (settings.scenario === 'phased') expectedRelation = scenarioHours <= baseHours;
      else expectedRelation = true; // full should equal base

      checks.push({
        name: `Scenario (${settings.scenario}) hours`,
        pass: expectedRelation,
        details: `Scenario mid: ${Math.round(scenarioHours)}, Base mid: ${Math.round(baseHours)}`
      });
    }

    // Check 9: Team size affects days
    if (settings.team && settings.team > 1) {
      const soloEstimation = estimate(analysis.candidates, null, { ...settings, team: 1 });
      const soloDays = (soloEstimation.days[0] + soloEstimation.days[1]) / 2;
      const teamDays = (estimation.days[0] + estimation.days[1]) / 2;

      checks.push({
        name: 'Team size reduces days',
        pass: teamDays < soloDays,
        details: `Solo mid: ${Math.round(soloDays)}, Team(${settings.team}) mid: ${Math.round(teamDays)}`
      });
    }

    // Check 10: Blockers include pending dependencies
    if (estimation.pending.length > 0) {
      checks.push({
        name: 'Pending dependencies in blockers',
        pass: estimation.blockers.some(b => estimation.pending.some(p => b.includes(p))),
        details: `Pending: ${estimation.pending.join(', ')}`
      });
    }

    // Check 11: Work items have valid ranges
    checks.push({
      name: 'Work item ranges valid',
      pass: estimation.work.every(w => w.range[0] <= w.range[1] && w.range[0] >= 0),
      details: 'All work items have low <= high >= 0'
    });

    // Check 12: Breakdown sums match hours
    for (let i = 0; i < 2; i++) {
      const breakdownSum = Object.values(estimation.breakdown[i]).reduce((a, b) => a + b, 0);
      checks.push({
        name: `Breakdown sums to hours (${i === 0 ? 'low' : 'high'})`,
        pass: breakdownSum === estimation.hours[i],
        details: `Breakdown: ${breakdownSum}, Hours: ${estimation.hours[i]}`
      });
    }

    // Check 13: Cost calculation
    const expectedCostLow = Math.ceil((estimation.hours[0] * settings.rate) / (settings.unit === 'day' ? settings.capacity : 1));
    const expectedCostHigh = Math.ceil((estimation.hours[1] * settings.rate) / (settings.unit === 'day' ? settings.capacity : 1));
    checks.push({
      name: 'Cost calculation correct',
      pass: estimation.cost[0] === expectedCostLow && estimation.cost[1] === expectedCostHigh,
      details: `Expected: ${expectedCostLow}/${expectedCostHigh}, Got: ${estimation.cost[0]}/${estimation.cost[1]}`
    });

    // Check 14: Days calculation
    const expectedDaysLow = Math.ceil(estimation.hours[0] / (settings.capacity * settings.team));
    const expectedDaysHigh = Math.ceil(estimation.hours[1] / (settings.capacity * settings.team));
    checks.push({
      name: 'Days calculation correct',
      pass: estimation.days[0] === expectedDaysLow && estimation.days[1] === expectedDaysHigh,
      details: `Expected: ${expectedDaysLow}/${expectedDaysHigh}, Got: ${estimation.days[0]}/${estimation.days[1]}`
    });

    // Print check results
    console.log('\n--- Validation Checks ---');
    let passed = 0;
    for (const check of checks) {
      const status = check.pass ? '✅' : '❌';
      console.log(`  ${status} ${check.name}: ${check.details}`);
      if (check.pass) passed++;
    }
    console.log(`\nPassed: ${passed}/${checks.length}`);
    if (passed === checks.length) totalPassed++;

    results.push({
      name: testCase.name,
      input: testCase.input,
      estimation,
      checks,
      passed,
      total: checks.length
    });
  }

  // Summary
  console.log('\n\n');
  console.log('='.repeat(60));
  console.log('FEASIBILITY ENGINE AUDIT SUMMARY');
  console.log('='.repeat(60));
  console.log(`\nTotal test cases: ${totalTests}`);
  console.log(`Fully passing: ${totalPassed}/${totalTests} (${((totalPassed/totalTests)*100).toFixed(1)}%)`);

  // Per-check pass rates
  const checkStats = {};
  for (const r of results) {
    for (const check of r.checks) {
      if (!checkStats[check.name]) checkStats[check.name] = { total: 0, passed: 0 };
      checkStats[check.name].total++;
      if (check.pass) checkStats[check.name].passed++;
    }
  }

  console.log('\n--- Per-Check Pass Rates ---');
  for (const [name, stats] of Object.entries(checkStats).sort((a,b) => a[0].localeCompare(b[0]))) {
    console.log(`${name}: ${stats.passed}/${stats.total} = ${((stats.passed/stats.total)*100).toFixed(1)}%`);
  }

  // Catalogue audit
  console.log('\n--- Feature Catalogue Audit ---');
  const catalogue = {
    payments: [16, 36],
    accounts: [12, 28],
    admin: [24, 48],
    mobile: [48, 120],
    store: [32, 72],
    blog: [8, 20],
    booking: [20, 48],
    languages: [10, 28],
    chat: [8, 24],
    integrations: [12, 36],
    newsletter: [6, 14],
    cms: [16, 36],
    ai: [24, 64],
    database: [10, 26],
    security: [8, 24],
    form: [4, 10],
    deployment: [4, 10],
  };

  console.log('Feature catalogue (hours low-high):');
  for (const [id, [low, high]] of Object.entries(catalogue)) {
    const ratio = high / low;
    console.log(`  ${id.padEnd(15)}: ${low.toString().padStart(3)}-${high.toString().padStart(3)}h (ratio: ${ratio.toFixed(1)}x)`);
  }

  // Base estimates by type
  console.log('\n--- Base Estimates by Project Type ---');
  const baseEstimates = {
    'saas/platform/dashboard': [32, 72],
    'landing/maintenance': [8, 16],
    'default (website/ecommerce/portfolio/ai/mobile/unknown)': [16, 32],
  };
  for (const [type, [low, high]] of Object.entries(baseEstimates)) {
    console.log(`  ${type.padEnd(45)}: ${low}-${high}h`);
  }

  // Save detailed results
  const outputPath = path.join(process.cwd(), 'evaluation', 'feasibility-audit-results.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    summary: {
      totalTests,
      fullyPassing: totalPassed,
      passRate: (totalPassed/totalTests)*100,
      checkStats
    },
    results,
    catalogue,
    baseEstimates
  }, null, 2));

  console.log(`\nDetailed results saved to ${outputPath}`);

  return { totalPassed, totalTests, results };
}

runFeasibilityAudit();