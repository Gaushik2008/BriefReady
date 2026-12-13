import { DECISIONS } from './engine/checklist.js';
import { currentRows, statusesOf, scopeState } from './engine/replyLoop.js';
import { computeRisk } from './engine/risk.js';
import { assessReadiness } from './engine/readiness.js';
import { internalConflicts } from './engine/conflicts.js';
import { detectProjectType, coverTopics } from './engine/projectTypes.js';
import { buildScopeBoundaries } from './engine/scopeBoundaries.js';

export const MAX_BYTES = 10 * 1024 * 1024;
const string = x => typeof x === 'string';
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const list = (x, check) => Array.isArray(x) && x.every(check);
function requireValid(ok) {
  if (!ok) throw new Error('Invalid or unsupported BriefReady project.');
}

function validateTree(value, depth = 0) {
  requireValid(depth < 30);
  if (typeof value === 'number') requireValid(Number.isFinite(value));
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      requireValid(!['__proto__', 'prototype', 'constructor'].includes(key));
      validateTree(child, depth + 1);
    }
  }
}

const scalar = x => ['string','boolean','number'].includes(typeof x);
const validSetting = x => scalar(x) || (object(x) && Object.values(x).every(v => scalar(v) || list(v,string)));
const row = r => object(r) && DECISIONS.some(d => d.id === r.id && d.label === r.label)
  && (r.evidence == null || (object(r.evidence) && string(r.evidence.strength)
    && string(r.evidence.reason) && list(r.evidence.conflicts ?? [],string)))
  && (r.text == null || string(r.text)) && (r.status === 'missing' ? r.quote == null :
    ['confirmed','unclear'].includes(r.status) && string(r.quote) && r.quote.trim().length > 0);
const rows = rs => list(rs, row) && rs.length === DECISIONS.length && new Set(rs.map(r => r.id)).size === rs.length;
const scope = s => object(s) && string(s.label) && string(s.quote) && (!s.why || string(s.why));

function validateState({ result, loop, items, settings, answers }) {
  requireValid(object(result) && string(result.text) && result.text.trim() && result.text.length <= 4000
    && (result.notice == null || string(result.notice)) && rows(result.rows)
    && list(result.dropped ?? [], d => (d.decision == null || string(d.decision)) && (d.reason == null || string(d.reason)))
    && Object.values(settings).every(validSetting) && Object.values(answers).every(string)
    && object(loop) && rows(loop.base) && string(loop.original)
    && list(loop.replies, (r,i) => r.n === i+1 && string(r.text) && r.text.length <= 4000
      && list(r.newScope,scope) && list(r.futureScope,scope) && list(r.excludedScope,scope))
    && list(items, i => string(i.id) && string(i.label) && string(i.text) && string(i.original)
      && typeof i.done === 'boolean') && object(settings) && object(answers));
  const grounded = r => !r.quote || result.text.includes(r.quote);
  requireValid(result.rows.every(grounded) && loop.base.every(grounded)
    && (!loop.original || loop.original === result.text));
  const event = e => string(e.id) && string(e.label) && Number.isInteger(e.reply) && !!loop.replies[e.reply-1]
    && DECISIONS.some(d => d.id === e.decision) && (e.cue == null || string(e.cue));
  requireValid(list(loop.changes, c => event(c) && row(c.before) && row(c.after)
    && loop.replies[c.reply-1].text.includes(c.after.quote)
    && c.decision === c.before.id && c.decision === c.after.id && typeof c.undone === 'boolean')
    && list(loop.conflicts, c => event(c) && string(c.previous) && string(c.incoming)
      && loop.replies[c.reply-1].text.includes(c.incoming)
      && [null,'accept','keep','superseded'].includes(c.resolved)));
}

export function parseProject(raw) {
  requireValid(string(raw) && new TextEncoder().encode(raw).length <= MAX_BYTES);
  const p = JSON.parse(raw);
  validateTree(p);
  requireValid(object(p) && [1,2].includes(p.schema) && string(p.name) && p.name.trim() && p.name.length <= 100);
  // Version 1 stored a single dated workspace without approval metadata.
  if (p.schema === 1) {
    p.versions = [{ id: 1, date: p.date, approved: false, state: { settings: {}, answers: {}, ...p.state } }];
    delete p.state;
    p.schema = 2;
    p.archived = false;
  }
  requireValid(typeof p.archived === 'boolean' && Array.isArray(p.versions) && p.versions.length);
  p.versions.forEach((v,i) => {
    requireValid(object(v) && v.id === i+1 && string(v.date) && Number.isFinite(Date.parse(v.date))
      && typeof v.approved === 'boolean' && (!v.approved || (string(v.approver) && v.approver.trim()))
      && (v.restoredFrom == null || (Number.isInteger(v.restoredFrom) && v.restoredFrom > 0 && v.restoredFrom < v.id))
      && object(v.state));
    validateState(v.state);
  });
  return p;
}

export function snapshot(project, state, { approver = '', restoredFrom } = {}) {
  const versions = project.versions;
  if (restoredFrom != null) state = versions[restoredFrom-1]?.state;
  const {Risk, Readiness} = comparisonFields(state);
  const next = { risk: Risk, readiness: Readiness, state, id: versions.length+1, date: new Date().toISOString(),
    approved: !!approver.trim(), approver: approver.trim(), restoredFrom };
  return parseProject(JSON.stringify({ ...project, versions: [...versions, next] }));
}

export function newProject(name, state) {
  return snapshot({ schema: 2, id: crypto.randomUUID(), name: name.trim(), archived: false, versions: [] }, state);
}

export function comparisonFields({ loop, result, items, settings, answers }) {
  const current = currentRows(loop);
  const texts = [result.text, ...loop.replies.map(r => r.text)];
  const open = loop.conflicts.filter(c => !c.resolved);
  const type = detectProjectType(result.text);
  const topics = type ? coverTopics(texts.join('\n'), type.id) : [];
  const readiness = assessReadiness({ rows: current, topics, conflicts: [...internalConflicts(result.text), ...open] });
  const boundaries = buildScopeBoundaries({ rows: current, texts, ...scopeState(loop) });
  const fields = {
    Source: texts.at(-1), Conversation: texts.join('\n\n'), Risk: computeRisk(statusesOf(current)).score + '/100',
    Readiness: readiness.percent + '% · ' + readiness.verdict,
    ...Object.fromEntries(current.map(r => [r.label, [r.status, r.quote].filter(Boolean).join(' · ')])),
    Conflicts: loop.conflicts.map(c => [c.previous,c.incoming,c.resolved || 'open'].join(' → ')).join('\n'),
    Brief: items.map(i => (i.done ? '✓ ' : '○ ') + i.label + ' · ' + i.text).join('\n'),
    Assumptions: JSON.stringify(settings), Answers: JSON.stringify(answers)
  };
  for (const key of ['included','excluded','later','needsAgreement']) {
    fields[key] = boundaries[key].map(s => s.quote || s.reason).join('\n');
  }
  return fields;
}

// Read and check the revision token in the same transaction as the write.
function transaction(mode, read, finish = (_,data) => data) {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('briefready-projects', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('projects',mode);
      db.close();
      let output, failure;
      tx.oncomplete = () => resolve(output);
      tx.onabort = () => reject(failure || tx.error);
      const store = tx.objectStore('projects');
      read(store).onsuccess = event => {
        try { output = finish(store,event.target.result); }
        catch (error) { failure = error; tx.abort(); }
      };
    };
  });
}

export async function listProjects() {
  const records = await transaction('readonly', store => store.getAll());
  return records.map(record => {
    try { return parseProject(JSON.stringify(record)); }
    catch { return { id: record.id, corrupt: true, raw: record }; }
  });
}

export function persist(project, remove = false) {
  const next = remove ? null : parseProject(JSON.stringify({ ...project, token: crypto.randomUUID() }));
  return transaction('readwrite', store => store.get(project.id), (store, existing) => {
    if (existing ? existing.token !== project.token : project.token != null)
      throw new Error('This project changed in another tab. Refresh the list or save a copy.');
    if (remove) store.delete(project.id);
    else store.put(next);
    return next;
  });
}
