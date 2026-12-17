// Worst-case realistic fixtures for BriefReady components
// Every value is plausible or schema-backed, never random.
// Covers: long names, Unicode, missing fields, empty states, single items, huge lists, RTL, emoji.

import { analyseFast } from '../engine/analyse.js';
import { createLoop, applyReply } from '../engine/replyLoop.js';

// ──────────────────────────────────────────────────────────────────────────────
// BASE REQUESTS
// ──────────────────────────────────────────────────────────────────────────────

export const demoRequest =
  'Build an e-commerce website quickly. My budget is ₹50,000.';

export const worstRequest = `
Hi team, we need an online store for our family business —
Gautam & Associates International Holdings (Pvt.) Ltd. —
selling handcrafted jewelry and accessories.
Budget is around ₹50,000–₹75,000 INR, maybe more if needed.
We'd like it live by Diwali this year, so roughly 3–4 weeks from now.
Need about 100 products with variants (sizes, colours, materials).
Online payments via Razorpay and UPI, plus cash on delivery for Tier-2 cities.
Customer accounts with wishlist and order history.
Admin dashboard for inventory, orders, and basic analytics.
Shipping across India with Shiprocket integration, free over ₹999.
Also need a blog for SEO, WhatsApp chat button, and multi-language (Hindi, Tamil, English).
No dark mode please — our brand is light and airy.
Exclude: no subscription billing, no affiliate system, no POS integration.
`;

export const emptyRequest = '';

export const oneLineRequest = 'Build a portfolio website.';

export const hugeRequest = Array(50)
  .fill(
    'We need a comprehensive e-commerce platform with user accounts, admin dashboard, payment integration, inventory management, shipping calculators, multi-currency support, blog, newsletter, analytics dashboard, review system, wishlist, gift cards, loyalty points, referral program, affiliate tracking, abandoned cart recovery, upsell/cross-sell engine, A/B testing framework, personalization engine, recommendation engine, chat support, ticketing system, knowledge base, community forum, event calendar, booking system, subscription billing, marketplace features, vendor management, commission tracking, payout automation, tax calculation, compliance reporting, audit logs, backup/restore, staging environment, CI/CD pipeline, monitoring, alerting, log aggregation, distributed tracing, rate limiting, DDoS protection, WAF, SSL management, DNS management, CDN configuration, edge caching, image optimization, video transcoding, live streaming, WebRTC integration, push notifications, email templates, SMS templates, WhatsApp Business API, Telegram bot, Discord integration, Slack notifications, webhook system, API documentation, SDK generation, GraphQL gateway, REST API, gRPC services, message queue, event sourcing, CQRS, saga pattern, circuit breaker, retry logic, bulkhead pattern, timeout handling, fallback responses, health checks, readiness probes, liveness probes, graceful shutdown, blue-green deployment, canary release, feature flags, A/B testing, dark launch, shadow traffic, chaos engineering, load testing, stress testing, soak testing, spike testing, endurance testing, volume testing, scalability testing, capacity planning, performance profiling, memory leak detection, CPU profiling, GC tuning, JVM tuning, container optimization, Kubernetes tuning, service mesh, Istio, Linkerd, Consul, Vault, etcd, Zookeeper, Kafka, RabbitMQ, NATS, Redis, Memcached, Cassandra, MongoDB, PostgreSQL, MySQL, MariaDB, SQLite, DynamoDB, Firestore, Bigtable, Spanner, CosmosDB, Neo4j, Elasticsearch, Solr, Algolia, MeiliSearch, Typesense, OpenSearch, ClickHouse, Druid, Pinot, Apache Iceberg, Delta Lake, Hudi, Parquet, ORC, Avro, Protobuf, Thrift, gRPC, REST, GraphQL, SOAP, WebSocket, Server-Sent Events, MQTT, CoAP, AMQP, STOMP, Webhooks, Polling, Long Polling, Short Polling'
  )
  .join(' ');

// ──────────────────────────────────────────────────────────────────────────────
// ANALYSIS RESULTS (rows) FOR EACH REQUEST
// ──────────────────────────────────────────────────────────────────────────────

function analyse(text) {
  try {
    return analyseFast(text);
  } catch {
    return { rows: [], text: '', droppedCount: 0, notice: null };
  }
}

export const demoResult = analyse(demoRequest);
export const worstResult = analyse(worstRequest);
export const emptyResult = analyse(emptyRequest);
export const oneLineResult = analyse(oneLineRequest);
export const hugeResult = analyse(hugeRequest);

// ──────────────────────────────────────────────────────────────────────────────
// LOOP WITH REPLIES (for ReplyLoop, Changes, Audit Trail)
// ──────────────────────────────────────────────────────────────────────────────

const reply1 =
  'I need 100 products, online payments, customer accounts and an admin dashboard. Launch within three weeks. Budget ₹50,000–₹75,000.';

const reply2 =
  'Also add AI product recommendations, but keep the same budget. And we need it in Hindi, Tamil, and English.';

const reply3 =
  'Actually, change the deadline to two weeks. And exclude the blog — we don\'t need that anymore.';

function buildLoop(requestText, replies) {
  let loop = createLoop(analyse(requestText).rows, requestText);
  for (const reply of replies) {
    const r = analyseFast(reply);
    loop = applyReply(loop, reply, r.rows);
  }
  return loop;
}

export const demoLoop = buildLoop(demoRequest, [reply1, reply2, reply3]);
export const worstLoop = buildLoop(worstRequest, [reply1, reply2, reply3]);
export const emptyLoop = null;
export const oneLineLoop = buildLoop(oneLineRequest, [reply1]);
export const hugeLoop = buildLoop(hugeRequest, [reply1, reply2, reply3]);

// ──────────────────────────────────────────────────────────────────────────────
// DERIVED DATA FOR EACH MODE
// ──────────────────────────────────────────────────────────────────────────────

import { riskFactors as riskFactorsFn } from '../engine/evidence.js';
import { assessReadiness } from '../engine/readiness.js';
import { buildScopeBoundaries } from '../engine/scopeBoundaries.js';
import { acceptanceCriteria } from '../engine/acceptance.js';
import { detectProjectType, coverTopics, topicQuestions } from '../engine/projectTypes.js';
import { internalConflicts, conflictQuestions } from '../engine/conflicts.js';
import { buildQuestions } from '../engine/questions.js';
import { computeRisk } from '../engine/risk.js';
import { currentRows, auditTrail, scopeState } from '../engine/replyLoop.js';
import { buildClientBrief } from '../engine/clientBrief.js';
import { createBrief } from '../engine/brief.js';

function deriveAll(loop, result) {
  if (!loop || !result) return null;
  const rows_ = currentRows(loop);
  const allText = [result.text, ...loop.replies.map((r) => r.text)].join('\n');
  const type = detectProjectType(result.text);
  const topics = type ? coverTopics(allText, type.id) : [];
  const conflicts = internalConflicts(result.text);
  const questions = buildQuestions(rows_, [...conflictQuestions(conflicts), ...topicQuestions(topics)]);
  const factors = riskFactorsFn(rows_);
  const boundaries = buildScopeBoundaries({ rows: rows_, texts: [result.text, ...loop.replies.map((r) => r.text)], ...scopeState(loop) });
  const criteria = acceptanceCriteria(rows_);
  const readiness = assessReadiness({ rows: rows_, topics, conflicts: [...conflicts.map((c) => ({ decision: c.decision })), ...(loop.conflicts ?? []).filter((c) => !c.resolved).map((c) => ({ decision: c.decision }))] });
  const clientDoc = buildClientBrief({ request: result.text, rows: rows_, boundaries, criteria, topics, generatedAt: new Date().toISOString().slice(0, 10) });
  const trail = auditTrail(loop);
  const brief = createBrief(rows_);
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const r of rows_) counts[r.status]++;
  const risk = computeRisk({ confirmed: counts.confirmed, unclear: counts.unclear, missing: counts.missing });

  return {
    rows: rows_,
    result,
    loop,
    type,
    topics,
    conflicts,
    questions,
    factors,
    boundaries,
    criteria,
    readiness,
    clientDoc,
    trail,
    brief,
    counts,
    risk,
  };
}

export const demoData = deriveAll(demoLoop, demoResult);
export const worstData = deriveAll(worstLoop, worstResult);
export const emptyData = deriveAll(emptyLoop, emptyResult);
export const oneLineData = deriveAll(oneLineLoop, oneLineResult);
export const hugeData = deriveAll(hugeLoop, hugeResult);

// ──────────────────────────────────────────────────────────────────────────────
// SELECTOR: returns the right fixture for the current mode
// ──────────────────────────────────────────────────────────────────────────────

export function getFixture(mode) {
  switch (mode) {
    case 'worst':
      return worstData;
    case 'empty':
      return emptyData;
    case 'one':
      return oneLineData;
    case 'huge':
      return hugeData;
    default:
      return demoData;
  }
}

export function getRequest(mode) {
  switch (mode) {
    case 'worst':
      return worstRequest;
    case 'empty':
      return emptyRequest;
    case 'one':
      return oneLineRequest;
    case 'huge':
      return hugeRequest;
    default:
      return demoRequest;
  }
}

export function getLoop(mode) {
  switch (mode) {
    case 'worst':
      return worstLoop;
    case 'empty':
      return emptyLoop;
    case 'one':
      return oneLineLoop;
    case 'huge':
      return hugeLoop;
    default:
      return demoLoop;
  }
}

export function getResult(mode) {
  switch (mode) {
    case 'worst':
      return worstResult;
    case 'empty':
      return emptyResult;
    case 'one':
      return oneLineResult;
    case 'huge':
      return hugeResult;
    default:
      return demoResult;
  }
}