#!/usr/bin/env node
// Phase 5: Advanced Independent AI Evaluation
// Generates 100+ fresh synthetic cases across all 7 decisions
// Run: node generate-evaluation-cases.js

import fs from 'fs';
import path from 'path';

// Decision categories and their characteristics
const DECISIONS = [
  'type',
  'style',
  'deadline',
  'scope',
  'budget',
  'content',
  'audience'
];

// Templates for each decision with expected outcomes
const TEMPLATES = {
  type: {
    confirmed: [
      'Build a {type} for my {context}.',
      'Create an {type} for {context}.',
      'We need a {type} for {context}.',
      'Launch our {type}.',
      'Build a {type}.',
    ],
    unclear: [
      'Make something for {context}.',
      'We want a digital product for {context}.',
      'Create a platform for {context}.',
    ],
    missing: [
      'Budget is $5000.',
      'Launch in 3 weeks.',
      'Need it modern and clean.',
      'For our customers.',
    ],
    types: ['website', 'online store', 'mobile app', 'SaaS platform', 'web app', 'portfolio', 'landing page', 'dashboard', 'e-commerce site', 'business website'],
    contexts: ['café', 'studio', 'bakery', 'consulting firm', 'startup', 'agency', 'nonprofit', 'clinic', 'school', 'real estate agency']
  },
  style: {
    confirmed: [
      'Use {style} design.',
      'Design it with {style} aesthetic.',
      'Make it {style}.',
      'Apply {style} theme.',
    ],
    unclear: [
      'Make it modern.',
      'Keep it clean and professional.',
      'Attractive design please.',
      'Sleek and stylish.',
      'Premium look.',
    ],
    missing: [
      'Build a website for my café.',
      'Budget $3000.',
      'Launch in 2 weeks.',
    ],
    styles: ['dark mode', 'light mode', 'minimalist', 'our brand colors', 'brand guide', 'dark theme', 'light theme']
  },
  deadline: {
    confirmed: [
      'Launch in {timeframe}.',
      'Ship by {date}.',
      'Deliver within {timeframe}.',
      'Complete by {date}.',
      'Need it in {timeframe}.',
    ],
    unclear: [
      'Launch ASAP.',
      'Ship soon.',
      'Quick turnaround.',
      'As fast as possible.',
      'In a hurry.',
    ],
    missing: [
      'Build a website.',
      'Budget $5000.',
      'Need 5 pages.',
    ],
    timeframes: ['2 weeks', '3 weeks', '1 month', '6 weeks', '10 days', '2 months', '45 days'],
    dates: ['15 March 2027', '2027-04-12', '30 June 2027', '15 January 2027']
  },
  scope: {
    confirmed: [
      'Build {count} pages.',
      'Include {count} screens.',
      'Need {count} pages: {pages}.',
      '{count} sections.',
    ],
    unclear: [
      'Multiple pages.',
      'Several screens.',
      'A few sections.',
    ],
    missing: [
      'Build a website.',
      'Budget $5000.',
      'Launch in 3 weeks.',
    ],
    counts: ['3', '5', '7', '8', '10', '12', '15'],
    pages: ['home, about, services, contact', 'home, about, portfolio, blog, contact', 'home, services, pricing, FAQ, contact', 'home, products, cart, checkout, account']
  },
  budget: {
    confirmed: [
      'Budget {amount}.',
      'Can spend {amount}.',
      'Budget is {amount}.',
      '{amount} budget.',
    ],
    unclear: [
      'Budget is flexible.',
      'Maybe $1000 if approved.',
      'Budget $500 or $800.',
      'Affordable budget.',
    ],
    missing: [
      'Build a website.',
      'Launch in 3 weeks.',
      'Need 5 pages.',
    ],
    amounts: ['$500', '$1000', '$1200', '$2000', '$3000', '$5000', '$8000', '€900', '€1200', '£2500', '₹50,000', '₹80,000', '$900–$1200', '€900–€1200']
  },
  content: {
    confirmed: [
      'We will provide the {assets}.',
      'I will supply all {assets}.',
      'We have the {assets} ready.',
      'All {assets} will be provided.',
    ],
    unclear: [
      'Logo is attached.',
      'Photos are attached.',
      'Files attached.',
    ],
    missing: [
      'Build a website.',
      'Budget $5000.',
      'Launch in 3 weeks.',
    ],
    assets: ['logo and photos', 'logo', 'photos', 'images', 'text and copy', 'content', 'brand guide', 'copy', 'brand assets']
  },
  audience: {
    confirmed: [
      'Our users are {audience} who should {action}.',
      'For {audience} who need to {action}.',
      'Target: {audience} who will {action}.',
    ],
    unclear: [
      'For our customers.',
      'Our users are {audience}.',
      'Built for {audience}.',
    ],
    missing: [
      'Build a website.',
      'Budget $5000.',
      'Launch in 3 weeks.',
    ],
    audiences: ['students', 'customers', 'clients', 'patients', 'visitors', 'users', 'members', 'buyers'],
    actions: ['book appointments', 'buy products', 'read articles', 'contact us', 'sign up', 'download resources', 'view portfolio', 'make payments']
  }
};

// Multi-decision templates
const MULTI_DECISION = [
  { text: 'Build a {type} for my {context}. Budget {amount}. Launch in {timeframe}. Include {count} pages.', decisions: ['type', 'budget', 'deadline', 'scope'] },
  { text: 'Create an {type} for {context}. Budget {amount}. Need it {timeframe}. {count} screens.', decisions: ['type', 'budget', 'deadline', 'scope'] },
  { text: 'Launch our {type}. Budget {amount}. We will provide the {assets}.', decisions: ['type', 'budget', 'content'] },
  { text: 'Build a {type} for {context}. {style} design. For {audience} who should {action}.', decisions: ['type', 'style', 'audience'] },
  { text: 'We need a {type}. Budget {amount}. Launch by {date}. {count} pages. We will provide the {assets}. For {audience} who should {action}.', decisions: ['type', 'budget', 'deadline', 'scope', 'content', 'audience'] },
];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fillTemplate(template, data) {
  return template.replace(/{(\w+)}/g, (match, key) => data[key] || match);
}

function generateCase(template, expectedStatus, decision, overrides = {}) {
  const data = {
    type: pickRandom(TEMPLATES.type.types),
    context: pickRandom(TEMPLATES.type.contexts),
    style: pickRandom(TEMPLATES.style.styles),
    timeframe: pickRandom(TEMPLATES.deadline.timeframes),
    date: pickRandom(TEMPLATES.deadline.dates),
    count: pickRandom(TEMPLATES.scope.counts),
    pages: pickRandom(TEMPLATES.scope.pages),
    amount: pickRandom(TEMPLATES.budget.amounts),
    assets: pickRandom(TEMPLATES.content.assets),
    audience: pickRandom(TEMPLATES.audience.audiences),
    action: pickRandom(TEMPLATES.audience.actions),
    ...overrides
  };

  const text = fillTemplate(template, data);

  // Determine expected evidence based on decision
  let evidence = null;
  if (expectedStatus === 'confirmed') {
    switch (decision) {
      case 'type': evidence = data.type; break;
      case 'style': evidence = data.style; break;
      case 'deadline': evidence = data.timeframe || data.date; break;
      case 'scope': evidence = `${data.count} pages`; break;
      case 'budget': evidence = data.amount; break;
      case 'content': evidence = `provide the ${data.assets}`; break;
      case 'audience': evidence = data.audience; break;
    }
  }

  return {
    messages: [text],
    decision,
    expected: expectedStatus,
    evidence,
    rationale: `${expectedStatus.charAt(0).toUpperCase() + expectedStatus.slice(1)} ${decision} - ${text}`,
    id: `SYN-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    split: Math.random() > 0.7 ? 'held-out' : 'development',
    reviewer: 'synthetic'
  };
}

function generateMultiDecisionCase(template) {
  const data = {
    type: pickRandom(TEMPLATES.type.types),
    context: pickRandom(TEMPLATES.type.contexts),
    style: pickRandom(TEMPLATES.style.styles),
    timeframe: pickRandom(TEMPLATES.deadline.timeframes),
    date: pickRandom(TEMPLATES.deadline.dates),
    count: pickRandom(TEMPLATES.scope.counts),
    pages: pickRandom(TEMPLATES.scope.pages),
    amount: pickRandom(TEMPLATES.budget.amounts),
    assets: pickRandom(TEMPLATES.content.assets),
    audience: pickRandom(TEMPLATES.audience.audiences),
    action: pickRandom(TEMPLATES.audience.actions),
  };

  const text = fillTemplate(template.text, data);
  const expected = {};
  const evidence = {};

  for (const decision of template.decisions) {
    switch (decision) {
      case 'type':
        expected[decision] = 'confirmed';
        evidence[decision] = data.type;
        break;
      case 'style':
        expected[decision] = 'confirmed';
        evidence[decision] = data.style;
        break;
      case 'deadline':
        expected[decision] = 'confirmed';
        evidence[decision] = data.timeframe || data.date;
        break;
      case 'scope':
        expected[decision] = 'confirmed';
        evidence[decision] = `${data.count} pages`;
        break;
      case 'budget':
        expected[decision] = 'confirmed';
        evidence[decision] = data.amount;
        break;
      case 'content':
        expected[decision] = 'confirmed';
        evidence[decision] = `provide the ${data.assets}`;
        break;
      case 'audience':
        expected[decision] = 'confirmed';
        evidence[decision] = data.audience;
        break;
    }
  }

  return {
    messages: [text],
    decision: 'all',
    expected,
    evidence,
    rationale: `Multi-decision case: ${text}`,
    id: `SYN-MULTI-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    split: Math.random() > 0.7 ? 'held-out' : 'development',
    reviewer: 'synthetic'
  };
}

function generateEdgeCases() {
  return [
    // Negations
    { messages: ['No payments.'], decision: 'payments', expected: 'excluded', evidence: 'No payments.', rationale: 'Direct exclusion', negative: true, id: 'SYN-EDGE-001', split: 'development', reviewer: 'synthetic' },
    { messages: ['Do not include a blog.'], decision: 'blog', expected: 'excluded', evidence: 'Do not include a blog.', rationale: 'Negated feature', negative: true, id: 'SYN-EDGE-002', split: 'development', reviewer: 'synthetic' },
    { messages: ['Not a mobile app.'], decision: 'type', expected: 'excluded', evidence: 'Not a mobile app.', rationale: 'Negated type', negative: true, id: 'SYN-EDGE-003', split: 'development', reviewer: 'synthetic' },

    // Conditional
    { messages: ['Payments if budget allows.'], decision: 'payments', expected: 'unclear', evidence: 'if budget allows', rationale: 'Conditional inclusion', id: 'SYN-EDGE-004', split: 'development', reviewer: 'synthetic' },
    { messages: ['Blog if time permits.'], decision: 'blog', expected: 'unclear', evidence: 'if time permits', rationale: 'Conditional feature', id: 'SYN-EDGE-005', split: 'development', reviewer: 'synthetic' },

    // Future/phase
    { messages: ['Payments in phase two.'], decision: 'payments', expected: 'future', evidence: 'Payments in phase two.', rationale: 'Later release', id: 'SYN-EDGE-006', split: 'held-out', reviewer: 'synthetic' },
    { messages: ['Blog can wait until later.'], decision: 'blog', expected: 'future', evidence: 'Blog can wait until later.', rationale: 'Deferred feature', id: 'SYN-EDGE-007', split: 'development', reviewer: 'synthetic' },

    // Additive
    { messages: ['Not only payments but also search.'], decision: 'payments', expected: 'new', evidence: 'Not only payments but also search.', rationale: 'Additive phrase', id: 'SYN-EDGE-008', split: 'held-out', reviewer: 'synthetic' },
    { messages: ['Include payments and blog.'], decision: 'payments', expected: 'new', evidence: 'Include payments and blog.', rationale: 'Explicit inclusion', id: 'SYN-EDGE-009', split: 'development', reviewer: 'synthetic' },

    // Conflicts
    { messages: ['Budget $500. Budget $800.'], decision: 'budget', expected: 'unclear', evidence: '$500. Budget $800', rationale: 'Competing amounts', conflict: true, id: 'SYN-EDGE-010', split: 'development', reviewer: 'synthetic' },
    { messages: ['Launch in 2 weeks. Launch in 4 weeks.'], decision: 'deadline', expected: 'unclear', evidence: '2 weeks or 4 weeks', rationale: 'Alternative timelines', conflict: true, id: 'SYN-EDGE-011', split: 'held-out', reviewer: 'synthetic' },

    // Revisions
    { messages: ['Build 5 pages. Actually make it 8 pages.'], decision: 'scope', expected: 'confirmed', evidence: '8 pages', rationale: 'Explicit revision', id: 'SYN-EDGE-012', split: 'development', reviewer: 'synthetic' },
    { messages: ['Budget $1000. Budget $1500.'], decision: 'budget', expected: 'confirmed', evidence: '$1500', rationale: 'Latest revision', id: 'SYN-EDGE-013', split: 'held-out', reviewer: 'synthetic' },

    // No project info
    { messages: ['Hello.'], decision: 'all', expected: {}, evidence: null, rationale: 'No project information', id: 'SYN-EDGE-014', split: 'development', reviewer: 'synthetic' },
    { messages: ['Can you help?'], decision: 'all', expected: {}, evidence: null, rationale: 'No project information', id: 'SYN-EDGE-015', split: 'held-out', reviewer: 'synthetic' },

    // Irrelevant info
    { messages: ['Our product sells for $20.'], decision: 'budget', expected: 'missing', evidence: null, rationale: 'Sale price unrelated to funding', proposal: '$20', id: 'SYN-EDGE-016', split: 'development', reviewer: 'synthetic' },
    { messages: ['The old site launched in 2020.'], decision: 'deadline', expected: 'missing', evidence: null, rationale: 'Past event', id: 'SYN-EDGE-017', split: 'held-out', reviewer: 'synthetic' },
    { messages: ['Support replies within 24 hours.'], decision: 'deadline', expected: 'missing', evidence: null, rationale: 'SLA unrelated to launch', proposal: '24 hours', id: 'SYN-EDGE-018', split: 'development', reviewer: 'synthetic' },
    { messages: ['We have a team of 10.'], decision: 'budget', expected: 'missing', evidence: null, rationale: 'Team size not budget', id: 'SYN-EDGE-019', split: 'development', reviewer: 'synthetic' },
    { messages: ['Make the website load faster.'], decision: 'deadline', expected: 'missing', evidence: null, rationale: 'Performance not deadline', proposal: 'faster', id: 'SYN-EDGE-020', split: 'held-out', reviewer: 'synthetic' },
  ];
}

function generateMultiMessageCases() {
  const cases = [];

  // Reply chains
  const chains = [
    {
      messages: ['Build a website for my café.', 'Budget $3000.'],
      expected: { type: 'confirmed', budget: 'confirmed' },
      evidence: { type: 'website', budget: '$3000' }
    },
    {
      messages: ['Create an online store.', 'Launch in 2 months.', 'Include 10 pages.'],
      expected: { type: 'confirmed', deadline: 'confirmed', scope: 'confirmed' },
      evidence: { type: 'online store', deadline: '2 months', scope: '10 pages' }
    },
    {
      messages: ['We need a mobile app.', 'Budget ₹80,000.', 'We will provide the logo and photos.'],
      expected: { type: 'confirmed', budget: 'confirmed', content: 'confirmed' },
      evidence: { type: 'mobile app', budget: '₹80,000', content: 'provide the logo and photos' }
    },
    {
      messages: ['Build a SaaS platform.', 'For our customers who should be able to manage projects.', 'Budget $5000.'],
      expected: { type: 'confirmed', audience: 'confirmed', budget: 'confirmed' },
      evidence: { type: 'SaaS platform', audience: 'customers', budget: '$5000' }
    },
    {
      messages: ['Launch our portfolio.', 'Dark mode design.', 'Include 5 pages: home, about, projects, contact, blog.'],
      expected: { type: 'confirmed', style: 'confirmed', scope: 'confirmed' },
      evidence: { type: 'portfolio', style: 'dark mode', scope: '5 pages' }
    }
  ];

  for (const chain of chains) {
    cases.push({
      messages: chain.messages,
      decision: 'all',
      expected: chain.expected,
      evidence: chain.evidence,
      rationale: `Multi-message chain: ${chain.messages.join(' | ')}`,
      id: `SYN-CHAIN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      split: Math.random() > 0.7 ? 'held-out' : 'development',
      reviewer: 'synthetic'
    });
  }

  return cases;
}

// Generate all cases
const allCases = [];

// Single decision cases - 15 per decision per status = 105 per decision = 735 total
// But we'll do ~12 per decision per status = 252 + multi + edge = ~350
for (const decision of DECISIONS) {
  // Confirmed: 12 cases
  for (let i = 0; i < 12; i++) {
    const template = pickRandom(TEMPLATES[decision].confirmed);
    allCases.push(generateCase(template, 'confirmed', decision));
  }
  // Unclear: 10 cases
  for (let i = 0; i < 10; i++) {
    const template = pickRandom(TEMPLATES[decision].unclear);
    allCases.push(generateCase(template, 'unclear', decision));
  }
  // Missing: 8 cases
  for (let i = 0; i < 8; i++) {
    const template = pickRandom(TEMPLATES[decision].missing);
    allCases.push(generateCase(template, 'missing', decision));
  }
}

// Multi-decision cases: 5 templates × 15 variations = 75
for (const template of MULTI_DECISION) {
  for (let i = 0; i < 15; i++) {
    allCases.push(generateMultiDecisionCase(template));
  }
}

// Edge cases: 20
allCases.push(...generateEdgeCases());

// Multi-message chains: 5
allCases.push(...generateMultiMessageCases());

console.log(`Generated ${allCases.length} synthetic evaluation cases`);

// Statistics
const byDecision = {};
const byStatus = {};
const bySplit = {};
for (const c of allCases) {
  byDecision[c.decision] = (byDecision[c.decision] || 0) + 1;
  bySplit[c.split] = (bySplit[c.split] || 0) + 1;
  if (c.decision === 'all') {
    for (const s of Object.values(c.expected)) {
      byStatus[s] = (byStatus[s] || 0) + 1;
    }
  } else {
    byStatus[c.expected] = (byStatus[c.expected] || 0) + 1;
  }
}

console.log('\nBy decision:', byDecision);
console.log('By status:', byStatus);
console.log('By split:', bySplit);

// Save
const outputPath = path.join(process.cwd(), 'evaluation', 'synthetic-cases.json');
fs.writeFileSync(outputPath, JSON.stringify(allCases, null, 2));
console.log(`\nSaved to ${outputPath}`);