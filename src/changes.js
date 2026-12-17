import { buildQuestions } from './engine/questions.js';
import { internalConflicts, conflictQuestions } from './engine/conflicts.js';
import { detectProjectType, coverTopics, topicQuestions } from './engine/projectTypes.js';
import { createLoop, currentRows, statusesOf, scopeState } from './engine/replyLoop.js';
import { buildScopeBoundaries } from './engine/scopeBoundaries.js';
import { computeRisk } from './engine/risk.js';
import { assessReadiness } from './engine/readiness.js';
import { markdownLine } from './engine/markdown.js';

export const groups = ['Critical blockers', 'Quotation blockers', 'Technical dependencies', 'Scope clarification', 'Optional refinements'];
export const documents = ['Project brief','Scope baseline','Change request','Feasibility summary','Quotation readiness','Clarification report','Client approval'];
export const dispositions = ['Open','Follow-up','Answered','Deferred','Irrelevant'];

function review(rows, loop, settings, estimate) {
  const texts = [loop.original || '', ...loop.replies.map(r => r.text)];
  const type = detectProjectType(texts[0]);
  const topics = type ? coverTopics(texts.join('\n'), type.id) : [];
  const conflicts = [...internalConflicts(texts[0]), ...loop.conflicts.filter(c => !c.resolved)
    .map(c => ({...c, quotes:[c.previous,c.incoming], kind:c.decision}))];
  const scope = scopeState(loop);
  const boundaries = buildScopeBoundaries({ rows, texts, ...scope });
  const plan = estimate(rows,loop,settings);
  return { rows, loop, topics, conflicts, ...scope, boundaries,
    plan, risk: computeRisk(statusesOf(rows)).score,
    readiness: assessReadiness({rows, topics, conflicts}) };
}

export function adaptiveQuestions(view, answers = {}) {
  const {rows, topics, conflicts, newScope, plan} = view;
  const questions = new Map();
  const pending = new Set(conflicts.map(c=>c.decision));
  function add(group, key, text, context = '', why = '') {
    const id = JSON.stringify([key,context]);
    const status = dispositions.includes(answers[id]) ? answers[id] : 'Open';
    questions.set(id, {id, group:groups[group], text, status, why, active:dispositions.indexOf(status)<2});
  }
  for (const q of buildQuestions(rows, [...conflictQuestions(conflicts), ...topicQuestions(topics)])) {
    const row = rows.find(r => r.id === q.id);
    const evidence = row?.quote || topics.find(t => 'topic-'+t.id === q.id)?.quote;
    const group = q.decision ? 0 : q.priority === 'P1' ? 1 : q.priority === 'P3' ? 4 : 3;
    add(group,q.id,(row && evidence && q.id !== 'style' ? 'You mentioned “'+evidence+'”. ' : '')+q.text,
      q.decision ? q.text : evidence || '', q.why);
  }
  for (const row of rows) {
    if (!pending.has(row.id) && row.evidence?.conflicts?.length) {
      const quotes = [row.quote,...row.evidence.conflicts].filter(Boolean);
      add(0,'evidence:'+row.id,'Which '+row.label.toLowerCase()+' should we use — '+quotes.join(' or ')+'?',quotes);
    }
  }
  for (const b of new Set(plan.blockers)) {
    if (plan.readiness?.blockers.includes(b) || /^Resolve .* conflict$/.test(b)) continue;
    if ((b==='Confirm budget' || b==='Confirm working days') &&
        rows.some(r=>r.id===(b==='Confirm budget'?'budget':'deadline') && r.status!=='confirmed')) continue;
    const dependency = plan.dependencies.find(d=>b==='Confirm '+d);
    add(dependency ? 2 : 1, 'block:'+b, dependency
      ? 'Who will provide or confirm '+dependency+', and when?'
      : 'What adjustment can we agree on to resolve “'+b+'”?', dependency || JSON.stringify([plan.hours,plan.cost,plan.days,plan.budget,plan.deadline]));
  }
  for (const s of newScope) add(3,'scope:'+s.id,'Should we include “'+s.quote+'” in this release or schedule it later?',s.quote,s.why);
  return [...questions.values()].sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group)
    || dispositions.indexOf(b.status)-dispositions.indexOf(a.status));
}

const describe = r => r.status + (r.quote ? ' “'+r.quote+'”' : '');
const feature = s => s.label+' “'+s.quote+'”';
const range = values => values.join('–');
const summary = v => [range(v.plan.hours)+' h',v.plan.currency+' '+range(v.plan.cost),range(v.plan.days)+' days',
  'risk '+v.risk+'/100','readiness '+v.readiness.percent+'%'].join(' · ');

export function changeReview(rows, loop, state, project, estimate) {
  const versions = project?.versions ?? [];
  const approved = versions.filter(v=>v.approved).at(-1);
  const base = approved?.state.loop ?? createLoop(loop.base,loop.original);
  // Freeze assumptions across both calculations to isolate scope impact.
  const before = review(currentRows(base),base,state.settings,estimate);
  const now = review(rows,loop,state.settings,estimate);
  const changes = [];
  for (const row of rows) {
    const old = before.rows.find(r=>r.id===row.id);
    if (!old || describe(old)!==describe(row)) {
      const kind = !old || old.status==='missing' ? 'New requirement' : old.status==='unclear' ? 'Clarification' : 'Revision';
      changes.push(kind+' · '+row.label+' · '+(old ? describe(old) : 'absent')+' → '+describe(row));
    }
  }
  const features = l => {
    const map = new Map();
    for (const r of l.replies) for (const [key,label] of [['newScope','Expansion'],['futureScope','Deferred'],['excludedScope','Exclusion']])
      for (const s of r[key] ?? []) map.set(s.id ?? s.label,label+' · '+feature(s));
    return map;
  };
  const previous = features(base), next = features(loop);
  for (const [id,line] of next) if(previous.get(id)!==line) changes.push(line);
  for (const [id,line] of previous) if(!next.has(id)) changes.push('Removed from proposal · '+line);
  for (const c of now.conflicts) changes.push('Contradiction · '+c.quotes.join(' / '));
  for (const [left,right,label] of [[before,now,'New dependency'],[now,before,'Removed dependency']])
    for(const d of right.plan.dependencies) if(!left.plan.dependencies.includes(d)) changes.push(label+' · '+d);
  const latest = versions.at(-1);
  const saved = latest && JSON.stringify(latest.state.items)===JSON.stringify(state.items) && JSON.stringify(latest.state.loop)===JSON.stringify(loop)
    && JSON.stringify(latest.state.settings)===JSON.stringify(state.settings)
    && JSON.stringify(latest.state.answers??{})===JSON.stringify(state.answers??{});
  return {now,before,changes,questions:adaptiveQuestions(now,state.answers),versions,
    baseline:approved ? 'Approved version '+approved.id : 'Original request (unapproved)',
    version:saved ? 'Version '+latest.id : latest ? 'Draft after '+latest.id : 'Unsaved draft',
    approval:saved && latest.approved ? 'Approved internally' : 'Pending review',
    name:project?.name || 'Untitled project', items:state.items ?? [], settings:state.settings ?? {}};
}

export function documentSections(model,title) {
  const {now,before,changes,questions,baseline,approval,settings,versions}=model;
  const {plan,readiness}=now;
  const scopeLines = v => [
    ...v.rows.filter(r=>r.id==='scope' && r.status==='confirmed').map(describe),
    ...v.newScope.map(s=>'Addition · '+feature(s)),
    ...v.later.map(s=>'Deferred · '+feature(s)),
    ...(v.plan.work ?? []).filter(w=>w.kind==='excluded').map(w=>'Excluded · '+feature(w))
  ];
  const sections = {
    'Proposed scope':scopeLines(now),
    'Edited brief (working notes)':model.items.map(i=>i.label+' · '+i.text),
    'Confirmed requirements':now.rows.filter(r=>r.status==='confirmed').map(r=>r.label+' · '+describe(r)),
    'Open decisions':now.rows.filter(r=>r.status!=='confirmed').map(r=>r.label+' · '+describe(r)),
    'Included scope':now.rows.filter(r=>r.id==='scope' && r.status==='confirmed').map(describe),
    'Requested additions':now.newScope.map(feature),
    'Exclusion statements in conversation':now.boundaries.excluded.map(s=>s.quote),
    'Deferred work':now.later.map(feature),
    'Change request':[baseline,...before.rows.filter(r=>r.status==='confirmed').map(r=>r.label+' · '+describe(r)),
      ...scopeLines(before),...changes,approval],
    'Feasibility summary':['Before · '+summary(before),'Proposed · '+summary(now),
      'Both estimates use current assumptions. Ranges are planning estimates only.', 'Budget · '+plan.budgetFit,'Timeline · '+plan.timelineFit,...plan.dependencies.map(d=>'Dependency · '+d)],
    'Quotation readiness':[plan.quoteReady ? 'Ready to quote' : 'Review before quoting',readiness.verdict,...new Set([...readiness.blockers,...plan.blockers,...plan.recommendations]),
      ...(changes.length ? ['Review changes and obtain approval before revising the baseline.'] : [])],
    'Clarification report':questions.filter(q=>q.active).map(q=>q.group+' · '+q.text),
    'Estimation assumptions':Object.entries(settings).map(([k,v])=>k+' · '+JSON.stringify(v)),
    'Change history':versions.map(v=>v.id+' · '+v.date+(v.approved?' · Approved internally by '+v.approver:'')),
    'Client approval':[approval,'Internal record only. This does not constitute a digital signature.',
      'Decision ____________________    Name ____________________    Date __________']
  };
  if(title==='Scope baseline') sections[title]=[baseline,...before.rows.filter(r=>r.status==='confirmed').map(r=>r.label+' · '+describe(r)),...scopeLines(before)];
  const lead = {'Project brief':'Confirmed requirements','Client approval':'Client approval'}[title] ?? title;
  return Object.entries(sections).sort(([a],[b])=>Number(b===lead)-Number(a===lead));
}

export function renderDocument(model,title,markdown=false,date=new Date().toISOString()) {
  const clean = s=>markdown ? markdownLine(String(s)) : String(s);
  return [(markdown?'# ':'')+title,clean(model.name)+' · '+clean(model.version)+' · '+date,
    ...documentSections(model,title).map(([heading,lines])=>
      (markdown?'## ':'')+heading+'\n'+(lines.length ? lines.map(l=>'- '+clean(l)).join('\n') : 'None recorded'))].join('\n\n');
}
