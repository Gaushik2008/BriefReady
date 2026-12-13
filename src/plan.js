import { classifyScope } from './engine/scopeCreep.js';
import { classifyMention } from './engine/facts.js';
import { computeRisk } from './engine/risk.js';
import { assessReadiness } from './engine/readiness.js';
import { internalConflicts } from './engine/conflicts.js';
import { coverTopics, detectProjectType } from './engine/projectTypes.js';
import { DECISIONS } from './engine/checklist.js';

// Development hours only. Integration, release and quality work are separate.
const catalogue = {
  payments: [16, 36, 'Checkout', 'Payment provider', 'Order processing'],
  accounts: [12, 28, 'Authentication', 'Account recovery'],
  admin: [24, 48, 'Roles', 'Permissions', 'Data availability'],
  mobile: [48, 120, 'Device targets', 'Store access'],
  store: [32, 72, 'Product catalogue', 'Inventory data'],
  blog: [8, 20, 'Article content'],
  booking: [20, 48, 'Calendar access'],
  languages: [10, 28, 'Translations'],
  chat: [8, 24, 'Chat provider'],
  integrations: [12, 36, 'API access'],
  newsletter: [6, 14, 'Mail provider'],
  cms: [16, 36, 'Editor roles'],
  ai: [24, 64, 'Model access', 'Evaluation data'],
  database: [10, 26, 'Data model'],
  security: [8, 24, 'Security criteria'],
  form: [4, 10, 'Message destination'],
  deployment: [4, 10, 'Hosting', 'Domain', 'Production configuration'],
};
const extras = [
  ['ai', 'AI functionality', /\b(?:AI|LLM|machine learning)\b/i],
  ['database', 'Database', /\bdatabase\b/i],
  ['security', 'Security review', /\b(?:security|compliance)\b/i],
  ['form', 'Contact form', /\bcontact form\b/i],
  ['deployment', 'Deployment', /\b(?:deployment|deploy|hosting)\b/i],
];

export function cycles(graph) {
  const seen = new Set(),
    path = [],
    found = [];
  function visit(id) {
    if (path.includes(id)) {
      found.push([...path.slice(path.indexOf(id)), id].join(' → '));
      return;
    }
    if (seen.has(id)) return;
    seen.add(id);
    path.push(id);
    for (const next of graph[id] ?? []) if (Object.hasOwn(graph, next)) visit(next);
    path.pop();
  }
  Object.keys(graph).forEach(visit);
  return found;
}

function features(messages, rows) {
  const items = new Map();
  messages.forEach((text, source) => {
    const mentions = classifyScope(text);
    for (const [id, label, re] of extras) {
      const match = re.exec(text);
      if (match) mentions.push({ id, label, quote: match[0], kind: classifyMention(text, match.index) });
    }
    for (const item of mentions) {
      const history = items.get(item.id)?.history ?? [];
      items.set(item.id, { ...item, history: [...history, { source, quote: item.quote, kind: item.kind }] });
    }
  });
  if (!items.has('deployment'))
    items.set('deployment', { id: 'deployment', label: 'Deployment', kind: 'inferred', history: [] });
  const type = rows.find((r) => r.id === 'type' && r.status === 'confirmed')?.quote ?? '';
  const base = /saas|platform|dashboard/i.test(type)
    ? [32, 72]
    : /landing|maintenance/i.test(type)
      ? [8, 16]
      : [16, 32];
  return [
    { id: 'base', label: 'Core interface & setup', kind: 'inferred', history: [], range: base, needs: [] },
    ...Array.from(items.values(), (item) => {
      const [low, high, ...needs] = catalogue[item.id];
      return { ...item, range: [low, high], needs };
    }),
  ];
}

const valid = (value, min, max) =>
  Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;
function limits(rows, conflicts) {
  const quote = (id) =>
    conflicts.some((c) => c.decision === id)
      ? ''
      : (rows.find((r) => r.id === id && r.status === 'confirmed')?.quote ?? '');
  const money = quote('budget').replace(/,/g, '');
  const codes = [...money.matchAll(/₹|\$|€|£|\b(?:USD|EUR|INR|GBP|Rs)\b/gi)].map(
    ([s]) =>
      ({ '₹': 'INR', $: 'USD', '€': 'EUR', '£': 'GBP', RS: 'INR' })[s.toUpperCase()] ?? s.toUpperCase(),
  );
  const amounts = [...money.matchAll(/\d+(?:\.\d+)?\s*(k|lakh|million)?/gi)].map(
    (m) => parseFloat(m[0]) * ({ k: 1000, lakh: 100000, million: 1000000 }[m[1]?.toLowerCase()] ?? 1),
  );
  const deadline = quote('deadline');
  const duration = deadline.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(working days?|days?|weeks?)\b/i,
  );
  const n =
    duration &&
    (Number(duration[1]) ||
      'zero one two three four five six seven eight nine ten'.split(' ').indexOf(duration[1].toLowerCase()));
  const days =
    n > 0 && !/\d+\s*(?:-|–|to)\s*\d+/.test(deadline)
      ? Math.floor(n * (/week/i.test(duration[2]) ? 5 : /working/i.test(duration[2]) ? 1 : 5 / 7))
      : null;
  const budget =
    new Set(codes).size === 1 &&
    (amounts.length === 1 || (amounts.length === 2 && /(?:-|–|\bto\b|\bbetween\b.*\band\b)/i.test(money))) &&
    !/per |\/|%|crore|[0-9]m\b/i.test(money)
      ? Math.max(...amounts)
      : null;
  return { budget, days, currency: codes[0] };
}

export function estimate(rows = [], loop, settings = {}) {
  const s = settings ?? {};
  const original =
    loop?.original ||
    rows
      .map((r) => r.quote)
      .filter(Boolean)
      .join('\n');
  const messages = [original, ...(loop?.replies ?? []).map((r) => r.text ?? '')];
  // The shared detector recognises "from X to Y" but also flags bare X–Y ranges.
  const budgetQuote = rows.find((r) => r.id === 'budget' && r.status === 'confirmed')?.quote ?? '';
  let rangeQuote;
  const internal = internalConflicts(original).filter((c) => {
    if (c.decision !== 'budget' || c.quotes.length !== 2) return true;
    const [a, b] = c.quotes;
    const start = original.indexOf(a);
    const end = original.indexOf(b, start + a.length);
    const gap = original.slice(start + a.length, end);
    if (start < 0 || end < 0 || !/^\s*(?:to|–|-)\s*$/i.test(gap)) return true;
    const span = original.slice(start, end + b.length);
    if (!budgetQuote || !(span.includes(budgetQuote) || budgetQuote.includes(span))) return true;
    rangeQuote = span;
    return false;
  });
  const conflicts = [...internal, ...(loop?.conflicts ?? []).filter((c) => !c.resolved)];
  const type = detectProjectType(original);
  const topics = type ? coverTopics(messages.join('\n'), type.id) : [];
  const readiness = assessReadiness({ rows, topics, conflicts });
  const statuses = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  const risk = computeRisk(statuses).score;
  const open = DECISIONS.filter((d) => statuses[d.id] !== 'confirmed').map((d) => d.label);
  const blockers = [
    ...readiness.blockers.map((b) => b.label ?? b),
    ...conflicts.map((c) => 'Resolve ' + c.decision + ' conflict'),
  ];
  const client = limits(
    rangeQuote ? rows.map((r) => (r.id === 'budget' ? { ...r, quote: rangeQuote } : r)) : rows,
    conflicts,
  );
  const currency = /^[A-Z]{3}$/.test(s.currency) ? s.currency : (client.currency ?? 'USD');
  function number(key, fallback, min = 0, max = 1000000) {
    if (s[key] == null || s[key] === '') return fallback;
    if (valid(s[key], min, max)) return Number(s[key]);
    blockers.push('Check ' + key + ' input');
    return fallback;
  }
  const rate = number('rate', 50, 0.01);
  const team = Math.floor(number('team', 1, 1, 100));
  if (s.team && Number(s.team) !== team) blockers.push('Use a whole team size');
  const capacity = number('capacity', 6, 0.25, 24);
  const budget = number('budget', currency === client.currency ? client.budget : null, 0, 1e12);
  const deadline = number('deadline', client.days, 0, 36500);
  const scenario = s.scenario ?? 'full';
  const work = features(messages, rows).map((item) => {
    const { id, kind } = item;
    const priority =
      s.priority?.[id] ?? (['base', 'deployment', 'store', 'mobile'].includes(id) ? 'Essential' : 'Standard');
    const phase = s.phase?.[id] ?? (priority === 'Essential' ? 1 : 2);
    const included =
      id === 'base' ||
      (s.include?.[id] ??
        (['new', 'inferred'].includes(kind) &&
          (scenario !== 'mvp' || priority === 'Essential') &&
          (scenario !== 'phased' || phase === 1)));
    const low = number(id + 'Low', item.range[0], 0, 10000);
    const high = number(id + 'High', item.range[1], 0, 10000);
    if (low > high) blockers.push('Check range for ' + item.label);
    return { ...item, priority, phase, included, range: [Math.min(low, high), Math.max(low, high)] };
  });
  const active = work.filter((w) => w.included);
  for (const item of active) {
    if (['future', 'excluded'].includes(item.kind)) blockers.push('Obtain approval to include ' + item.label);
  }
  if (work.some((w) => !w.included && w.kind === 'new')) blockers.push('Agree revised scope with client');
  const dependencies = [...new Set(active.flatMap((w) => w.needs))];
  const pending = dependencies.filter((d) => s.reviewed?.[d] !== true);
  blockers.push(...pending.map((d) => 'Confirm ' + d));
  const graph = Object.fromEntries(
    active.map((w) => [w.id, [...w.needs, ...(Array.isArray(s.links?.[w.id]) ? s.links[w.id] : [])]]),
  );
  for (const [id, edges] of Object.entries(graph)) {
    for (const edge of edges)
      if (!dependencies.includes(edge) && !Object.hasOwn(graph, edge))
        blockers.push(id + ' requires ' + edge);
  }
  blockers.push(...cycles(graph).map((c) => 'Circular dependency ' + c));
  const testing = number('testing', 20, 0, 100) / 100;
  const integration = number('integration', 15, 0, 100) / 100;
  const contingency = number('contingency', 15, 0, 200) / 100;
  const maintenance = number('maintenance', 0, 0, 10000);
  const breakdown = [0, 1].map((i) => {
    const sum = (list) => list.reduce((total, w) => total + w.range[i], 0);
    const development = sum(active.filter((w) => w.id !== 'deployment'));
    const deployment = sum(active.filter((w) => w.id === 'deployment'));
    const qa = Math.ceil(development * testing);
    const interfaces = Math.ceil(
      sum(active.filter((w) => w.id !== 'deployment' && w.needs.length)) * integration,
    );
    const subtotal = development + deployment + qa + interfaces + maintenance;
    return {
      development,
      deployment,
      testing: qa,
      integration: interfaces,
      maintenance,
      contingency: Math.ceil(subtotal * contingency),
    };
  });
  const hours = breakdown.map((b) => Object.values(b).reduce((a, v) => a + v, 0));
  const cost = hours.map((h) => Math.ceil((h * rate) / (s.unit === 'day' ? capacity : 1)));
  const days = hours.map((h) => Math.ceil(h / (capacity * team)));
  function alignment(limit, range, name) {
    if (limit == null) {
      blockers.push('Confirm ' + name);
      return 'Unknown';
    }
    if (limit < range[1]) {
      blockers.push(name + ' may be insufficient');
      return limit < range[0] ? 'Shortfall' : 'At risk';
    }
    return 'Fits';
  }
  const budgetFit = alignment(budget, cost, 'budget');
  const timelineFit = alignment(deadline, days, 'working days');
  const recommendations = readiness.nextActions.map((a) => a.action);
  if (pending.length) recommendations.push('Verify technical prerequisites with the client.');
  if (budget != null && budget < cost[1])
    recommendations.push(
      'Defer lower priorities or raise the budget ceiling to ' + currency + ' ' + cost[1] + '.',
    );
  if (deadline != null && deadline < days[1])
    recommendations.push('Allow ' + days[1] + ' working days or reduce scope.');
  if (statuses.content !== 'confirmed') recommendations.push('Obtain final assets and copy.');
  const contributors = {
    delivery: Math.ceil(hours[1] / 16),
    dependencies: dependencies.length,
    uncertainty: open.length + conflicts.length,
  };
  const score = Object.values(contributors).reduce((a, b) => a + b, 0);
  const complexity = score >= 20 ? 'High' : score >= 10 ? 'Moderate' : 'Low';
  const planningRisk = Math.min(100, risk + 5 * blockers.length);
  return {
    hours,
    cost,
    days,
    currency,
    blockers,
    recommendations,
    dependencies,
    pending,
    graph,
    work,
    breakdown,
    budget,
    deadline,
    budgetFit,
    timelineFit,
    client,
    complexity,
    contributors,
    open,
    risk,
    readiness,
    planningRisk,
    quoteReady: readiness.ready && !blockers.length,
  };
}
