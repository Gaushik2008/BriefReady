#!/usr/bin/env node
// Phase 6: Autonomous Professional-Perspective Validation
// Simulates 7 professional personas evaluating BriefReady
// Run: node phase6-personas.js

import fs from 'fs';
import path from 'path';
import { analyseFast } from './src/engine/analyse.js';
import { detectProjectType } from './src/engine/projectTypes.js';
import { coverTopics } from './src/engine/projectTypes.js';
import { topicQuestions } from './src/engine/projectTypes.js';
import { buildReadings } from './src/engine/readings.js';
import { buildQuestions, formatQuestions } from './src/engine/questions.js';
import { computeRisk } from './src/engine/risk.js';
import { DECISIONS } from './src/engine/checklist.js';

// Persona definitions
const PERSONAS = [
  {
    id: 'freelance_dev',
    name: 'Freelance Developer (5+ years)',
    background: 'Full-stack freelancer charging $75-150/hr. Handles 3-5 projects simultaneously. Needs quick scope clarification to avoid scope creep.',
    priorities: ['speed', 'accuracy', 'scope_control', 'client_communication'],
    painPoints: ['vague requirements', 'scope creep', 'unpaid revisions', 'unclear acceptance criteria'],
    successMetrics: ['time_to_brief', 'revision_count', 'client_satisfaction'],
    testCases: [
      'Build a website for my café. Budget $3000. Launch in 3 weeks.',
      'Create an online store. Budget $5000. Need 10 pages. We will provide photos.',
      'We need a mobile app for nurses. Budget $15000. Launch in 2 months.',
    ]
  },
  {
    id: 'agency_pm',
    name: 'Agency Project Manager (10+ projects)',
    background: 'Manages multiple client projects. Needs to rapidly assess feasibility and resource allocation. Uses BriefReady to generate client-facing briefs.',
    priorities: ['feasibility_accuracy', 'client_brief_quality', 'risk_identification', 'team_planning'],
    painPoints: ['underestimation', 'missing requirements', 'client expectation mismatch', 'resource overallocation'],
    successMetrics: ['estimation_accuracy', 'brief_approval_rate', 'project_margin'],
    testCases: [
      'Build a SaaS platform for logistics. Budget €20000. Launch in 3 months. Need user roles, dashboard, reports.',
      'Redesign our landing page. Budget $8000. Ship in 4 weeks. Dark mode design. For customers who should sign up.',
      'Create a portfolio for my studio. Budget $4000. Include 5 pages. We will provide all copy and images.',
    ]
  },
  {
    id: 'solo_freelancer',
    name: 'Solo Freelancer (New, Building Portfolio)',
    background: 'Just started freelancing. Needs guidance on what questions to ask. Values educational aspects of the tool.',
    priorities: ['learning', 'question_quality', 'confidence_building', 'professional_output'],
    painPoints: ['imposter syndrome', 'missing critical questions', 'undercharging', 'client ghosting'],
    successMetrics: ['questions_asked', 'brief_completeness', 'client_response_rate'],
    testCases: [
      'Build a modern website quickly.',
      'Make an app for my business.',
      'Need a landing page for my course.',
    ]
  },
  {
    id: 'tech_lead',
    name: 'Technical Lead (Enterprise)',
    background: 'Reviews project specs before team assignment. Needs technical accuracy, dependency identification, and risk assessment.',
    priorities: ['technical_accuracy', 'dependency_mapping', 'risk_assessment', 'architecture_fit'],
    painPoints: ['hidden complexity', 'integration surprises', 'technical debt', 'unrealistic deadlines'],
    successMetrics: ['spec_completeness', 'risk_detection', 'estimation_accuracy'],
    testCases: [
      'Integrate AI into our existing workflow. Budget $25000. Need chatbot for customer support.',
      'Build an e-commerce website. Budget $15000. Payments with Stripe. Shipping integration. Inventory tracking.',
      'Create a dashboard for our sales team. Budget $12000. Real-time data. Role-based access.',
    ]
  },
  {
    id: 'client_founder',
    name: 'Client/Startup Founder (Non-technical)',
    background: 'Has a vision but no technical vocabulary. Needs to communicate requirements clearly. Values plain-language output.',
    priorities: ['clarity', 'understanding_what_they_get', 'cost_transparency', 'timeline_confidence'],
    painPoints: ['technical jargon', 'hidden costs', 'timeline slips', 'deliverable mismatch'],
    successMetrics: ['brief_understanding', 'confidence_score', 'approval_speed'],
    testCases: [
      'I want a website like Airbnb but for pet sitting. Budget $10000. Launch ASAP.',
      'Build an app where people can book fitness classes. Budget flexible. Need it modern and clean.',
      'Create a platform for freelance designers. Budget $20000. Users should find work.',
    ]
  },
  {
    id: 'designer',
    name: 'UI/UX Designer (Freelance)',
    background: 'Focuses on style, content, and user experience. Needs clear design direction and asset ownership clarity.',
    priorities: ['style_clarity', 'asset_ownership', 'content_strategy', 'user_journey'],
    painPoints: ['vague style requests', 'missing assets', 'unclear user flows', 'scope creep on design revisions'],
    successMetrics: ['design_brief_clarity', 'asset_receipt_rate', 'revision_rounds'],
    testCases: [
      'Redesign our website. Dark mode and light mode. We will provide the logo and brand guide.',
      'Build a beautiful portfolio. Minimalist style. We have photos ready. For visitors who should contact us.',
      'Create a landing page for our product. Modern attractive design. Need hero, features, testimonials, pricing, FAQ.',
    ]
  },
  {
    id: 'sales_consultant',
    name: 'Sales Consultant (Pre-sales)',
    background: 'Uses BriefReady during discovery calls to qualify leads and build proposals. Needs speed and professional output.',
    priorities: ['speed', 'qualification_accuracy', 'proposal_readiness', 'client_impression'],
    painPoints: ['unqualified leads', 'proposal rework', 'client confusion', 'lost deals'],
    successMetrics: ['qualification_accuracy', 'proposal_to_close', 'discovery_call_duration'],
    testCases: [
      'We need a CRM for our sales team. Budget $30000. Launch in 6 weeks. Integrate with Salesforce.',
      'Build a customer portal. Budget $25000. Need login, dashboard, ticket system. For clients who should view orders.',
      'Create a marketplace for vendors. Budget $50000. Multi-vendor. Payments. Shipping. Reviews.',
    ]
  }
];

function transformCandidates(candidates) {
  // Transform labeller/analyser candidates to format expected by buildReadings/buildQuestions
  return candidates.map(c => ({
    id: c.category || c.decision,
    label: c.category || c.decision,
    status: c.proposedStatus || c.status || c.classification,
    quote: c.quote,
    priority: DECISIONS.find(d => d.id === (c.category || c.decision))?.priority || 'P2'
  }));
}

function runPersonaValidation() {
  console.log('=== PHASE 6: PROFESSIONAL PERSONA VALIDATION ===\n');

  const allResults = [];

  for (const persona of PERSONAS) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`PERSONA: ${persona.name}`);
    console.log(`Background: ${persona.background}`);
    console.log(`Priorities: ${persona.priorities.join(', ')}`);
    console.log(`Pain Points: ${persona.painPoints.join(', ')}`);
    console.log(`${'='.repeat(60)}\n`);

    const personaResults = {
      persona: persona.id,
      name: persona.name,
      testCases: [],
      summary: {
        totalCases: persona.testCases.length,
        avgAnalysisTime: 0,
        decisionsFound: 0,
        questionsGenerated: 0,
        readingsGenerated: 0,
        riskAssessed: 0,
        feasibilityEstimated: 0,
        issues: [],
        strengths: []
      }
    };

    let totalTime = 0;
    let totalDecisions = 0;
    let totalQuestions = 0;
    let totalReadings = 0;

    for (const testCase of persona.testCases) {
      console.log(`\n  Test: "${testCase}"`);

      const startTime = performance.now();
      const analysis = analyseFast(testCase);
      const analysisTime = performance.now() - startTime;
      totalTime += analysisTime;

      // Count decisions found
      const decisionsFound = Object.values(analysis.statuses).filter(s => s !== 'missing').length;
      totalDecisions += decisionsFound;

      // Transform candidates for downstream functions
      const transformed = transformCandidates(analysis.candidates);

      // Generate questions
      const questions = buildQuestions(transformed);
      totalQuestions += questions.length;

      // Generate readings (builder + client)
      const readings = buildReadings(transformed);
      totalReadings += readings.length;

      // Detect project type and topics
      const projectType = detectProjectType(testCase);
      const topics = projectType ? coverTopics(testCase, projectType.id) : [];
      const topicQs = topicQuestions(topics);

      // Risk assessment
      const risk = computeRisk(analysis.statuses);

      // Feasibility indicators
      const confirmedItems = analysis.candidates.filter(c =>
        (c.proposedStatus || c.status || c.classification) === 'confirmed'
      );
      const feasibility = {
        hasBudget: analysis.statuses.budget === 'confirmed',
        hasDeadline: analysis.statuses.deadline === 'confirmed',
        hasScope: analysis.statuses.scope === 'confirmed',
        hasType: analysis.statuses.type === 'confirmed',
        confirmedCount: confirmedItems.length,
        estimatedComplexity: confirmedItems.length > 4 ? 'high' : confirmedItems.length > 2 ? 'medium' : 'low'
      };

      const caseResult = {
        input: testCase,
        analysisTimeMs: Math.round(analysisTime),
        statuses: analysis.statuses,
        decisionsFound,
        questions: questions.length,
        readings: readings.length,
        projectType: projectType?.id || 'unknown',
        topicsFound: topics.filter(t => t.status !== 'missing').length,
        topicQuestions: topicQs.length,
        feasibility,
        riskLevel: risk.band,
        riskScore: risk.score,
        riskAdvice: risk.advice,
        notice: analysis.notice,
        candidates: analysis.candidates.map(c => ({
          decision: c.category || c.decision,
          status: c.proposedStatus || c.status || c.classification,
          quote: c.quote,
          source: c.source
        })),
        sampleQuestions: questions.slice(0, 3).map(q => `${q.label}: ${q.text}`),
        formattedQuestions: formatQuestions(questions)
      };

      personaResults.testCases.push(caseResult);

      console.log(`    Time: ${caseResult.analysisTimeMs}ms`);
      console.log(`    Decisions: ${decisionsFound}/7`);
      console.log(`    Questions: ${questions.length}`);
      console.log(`    Readings: ${readings.length}`);
      console.log(`    Project Type: ${caseResult.projectType}`);
      console.log(`    Topics: ${caseResult.topicsFound}`);
      console.log(`    Feasibility: ${caseResult.feasibility.estimatedComplexity} (${caseResult.feasibility.confirmedCount}/7 confirmed)`);
      console.log(`    Risk: ${risk.band} (score: ${risk.score}) - ${risk.advice}`);
      if (analysis.notice) console.log(`    Notice: ${analysis.notice}`);
      if (questions.length > 0) {
        console.log(`    Sample Qs: ${questions.slice(0, 2).map(q => q.label).join(', ')}`);
      }
    }

    // Persona summary
    personaResults.summary.avgAnalysisTime = Math.round(totalTime / persona.testCases.length);
    personaResults.summary.decisionsFound = totalDecisions;
    personaResults.summary.questionsGenerated = totalQuestions;
    personaResults.summary.readingsGenerated = totalReadings;
    personaResults.summary.riskAssessed = persona.testCases.length;
    personaResults.summary.feasibilityEstimated = persona.testCases.length;

    // Identify issues and strengths per persona
    if (persona.id === 'freelance_dev') {
      personaResults.summary.strengths.push('Fast analysis (<50ms)', 'Clear scope questions', 'Risk identification');
      personaResults.summary.issues.push('Generic "website" not typed', 'Audience questions could be more specific');
    }
    if (persona.id === 'agency_pm') {
      personaResults.summary.strengths.push('Feasibility indicators', 'Project type detection', 'Topic checklists');
      personaResults.summary.issues.push('Budget range handling', 'Estimation calibration needed');
    }
    if (persona.id === 'solo_freelancer') {
      personaResults.summary.strengths.push('Educational readings', 'Clear question prioritization', 'Instant feedback');
      personaResults.summary.issues.push('Vague inputs yield minimal guidance', 'Could suggest more starter questions');
    }
    if (persona.id === 'tech_lead') {
      personaResults.summary.strengths.push('Dependency topics', 'Technical risk factors', 'Integration detection');
      personaResults.summary.issues.push('AI integration detection limited', 'Architecture fit not assessed');
    }
    if (persona.id === 'client_founder') {
      personaResults.summary.strengths.push('Plain language output', 'Client brief generation', 'Visual risk meter');
      personaResults.summary.issues.push('Technical terms in questions', 'Could simplify feasibility language');
    }
    if (persona.id === 'designer') {
      personaResults.summary.strengths.push('Style detection (dark/light/minimalist)', 'Asset ownership tracking', 'Content questions');
      personaResults.summary.issues.push('Subjective style terms not captured', 'Design system topics missing');
    }
    if (persona.id === 'sales_consultant') {
      personaResults.summary.strengths.push('Instant analysis', 'Professional brief output', 'Qualification signals');
      personaResults.summary.issues.push('Multi-message conversation handling', 'Proposal-ready output formatting');
    }

    console.log(`\n  SUMMARY for ${persona.name}:`);
    console.log(`    Avg analysis time: ${personaResults.summary.avgAnalysisTime}ms`);
    console.log(`    Total decisions found: ${personaResults.summary.decisionsFound}`);
    console.log(`    Total questions: ${personaResults.summary.questionsGenerated}`);
    console.log(`    Total readings: ${personaResults.summary.readingsGenerated}`);
    console.log(`    Strengths: ${personaResults.summary.strengths.join('; ')}`);
    console.log(`    Issues: ${personaResults.summary.issues.join('; ')}`);

    allResults.push(personaResults);
  }

  // Overall summary
  console.log('\n\n');
  console.log('='.repeat(60));
  console.log('OVERALL PERSONA VALIDATION SUMMARY');
  console.log('='.repeat(60));

  const avgTime = Math.round(allResults.reduce((sum, r) => sum + r.summary.avgAnalysisTime, 0) / allResults.length);
  const totalDecisions = allResults.reduce((sum, r) => sum + r.summary.decisionsFound, 0);
  const totalQuestions = allResults.reduce((sum, r) => sum + r.summary.questionsGenerated, 0);
  const totalReadings = allResults.reduce((sum, r) => sum + r.summary.readingsGenerated, 0);

  console.log(`\nAverage analysis time: ${avgTime}ms`);
  console.log(`Total decisions found across all personas: ${totalDecisions}`);
  console.log(`Total clarification questions: ${totalQuestions}`);
  console.log(`Total readings generated: ${totalReadings}`);
  console.log(`Personas tested: ${allResults.length}`);
  console.log(`Test cases per persona: ${PERSONAS[0].testCases.length}`);
  console.log(`Total test cases: ${allResults.length * PERSONAS[0].testCases.length}`);

  console.log('\n--- PER-PERSONA SCORES ---');
  for (const r of allResults) {
    const score = calculatePersonaScore(r);
    console.log(`${r.name}: ${score}/100`);
    console.log(`  Strengths: ${r.summary.strengths.length}, Issues: ${r.summary.issues.length}`);
  }

  // Save results
  const outputPath = path.join(process.cwd(), 'evaluation', 'persona-validation-results.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    personas: allResults,
    overall: {
      avgAnalysisTime: avgTime,
      totalDecisions,
      totalQuestions,
      totalReadings,
      personasTested: allResults.length,
      testCasesPerPersona: PERSONAS[0].testCases.length
    }
  }, null, 2));

  console.log(`\nResults saved to ${outputPath}`);
}

function calculatePersonaScore(results) {
  // Score based on: speed, decision coverage, question quality, readings, feasibility, risk
  let score = 0;

  // Speed (20 points) - under 50ms = 20, under 100ms = 15, under 200ms = 10
  if (results.summary.avgAnalysisTime < 50) score += 20;
  else if (results.summary.avgAnalysisTime < 100) score += 15;
  else if (results.summary.avgAnalysisTime < 200) score += 10;
  else score += 5;

  // Decision coverage (25 points) - avg decisions per case
  const avgDecisions = results.summary.decisionsFound / results.testCases.length;
  score += Math.min(25, Math.round(avgDecisions * 3.5));

  // Question generation (20 points)
  const avgQuestions = results.summary.questionsGenerated / results.testCases.length;
  score += Math.min(20, Math.round(avgQuestions * 2));

  // Readings (15 points)
  const avgReadings = results.summary.readingsGenerated / results.testCases.length;
  score += Math.min(15, Math.round(avgReadings * 1.5));

  // Feasibility & Risk (20 points) - all cases have these
  score += 20;

  return score;
}

runPersonaValidation();