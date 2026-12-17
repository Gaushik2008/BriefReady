import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Changes from '../src/Changes.jsx';
import {it, expect} from 'vitest';
import {emptyChecklist} from '../src/engine/checklist.js';
import {createLoop,applyReply,currentRows} from '../src/engine/replyLoop.js';
import {estimate} from '../src/plan.js';
import {changeReview,renderDocument,documents,documentSections} from '../src/changes.js';

const base = createLoop(emptyChecklist(),'Build a website');
const state = {loop:base,settings:{},answers:{},items:[]};
const project = {name:'Studio <client>',versions:[{id:1,approved:true,approver:'A',date:'2026-01-01',state}]};
const review = (loop=base,answers={})=>changeReview(currentRows(loop),loop,{...state,loop,answers},project,estimate);
const expanded = applyReply(base,'Also add payments.',emptyChecklist());

it('compares against approval without changing it',()=>{
  const saved = JSON.stringify(project);
  const m = review(expanded);
  expect(m.now.plan.hours[0]).toBeGreaterThan(m.before.plan.hours[0]);
  expect(m.changes.join(' ')).toMatch(/Expansion.*payments/i);
  expect(m.changes).toContain('New dependency · Checkout');
  expect(m.approval).toBe('Pending review');
  expect(review().approval).toBe('Approved internally');
  expect(JSON.stringify(project)).toBe(saved);
});
it('retires expansion questions on deferral',()=>{
  const later = applyReply(expanded,'Payments can wait until phase two.',emptyChecklist());
  expect(review(later).changes.join(' ')).toMatch(/Deferred.*payments/i);
  expect(review(later).questions.some(q=>q.text.includes('schedule it later'))).toBe(false);
});
it('remembers answered dependencies across unrelated replies and keeps follow-ups',()=>{
  const q = review().questions.find(q=>q.group==='Technical dependencies');
  expect(q).toBeDefined();
  const m = review(expanded,{[q.id]:'Answered'});
  expect(m.questions.find(x=>x.id===q.id).active).toBe(false);
  expect(documentSections(m,'Clarification report')[0][1].join(' ')).not.toContain(q.text);
  expect(review(base,{[q.id]:'Follow-up'}).questions.find(x=>x.id===q.id).active).toBe(true);
});
it('prioritizes conflicting evidence over a previously answered budget',()=>{
  const q = review().questions.find(q=>q.id.includes('budget'));
  const loop = {...base, conflicts:[{id:'conflict',decision:'budget',label:'Budget',previous:'$100',incoming:'$200'}]};
  const m = review(loop,{[q.id]:'Answered'});
  expect(m.questions[0]).toMatchObject({group:'Critical blockers',active:true});
  expect(m.questions[0].text).toMatch(/100.*200/);
});
it.each(documents)('exports %s with version, evidence, impact and internal approval terms',title=>{
  const m = review(expanded);
  const text = renderDocument(m,title,false,'2026-02-01');
  for(const phrase of [title,'Draft after 1','2026-02-01','payments','Proposed','digital signature']) expect(text).toContain(phrase);
  expect(renderDocument(m,title,true)).toContain('Studio &lt;client&gt;');
});

it('keeps questions available for an unrecognized project with the shared estimator',()=>{
  const loop = createLoop(emptyChecklist(),'Build something');
  const model = changeReview(loop.base,loop,{loop,settings:{}},null,estimate);
  expect(model.now.plan.hours[0]).toBeGreaterThan(0);
  expect(model.questions.length).toBeGreaterThan(0);
  expect(model.baseline).toContain('unapproved');
});

it('keeps edited drafts separate from internal approval',()=>{
  const draft = changeReview(base.base,base,{...state,items:[{label:'Budget',text:'Revised'}]},project,estimate);
  expect(draft.approval).toBe('Pending review');
  expect(renderDocument(draft,'Client approval')).toContain('Revised');
});

it('renders report controls and escaped client input',()=>{
  const html = renderToStaticMarkup(createElement(Changes,{rows:currentRows(expanded),loop:expanded,state:{...state,loop:expanded},project,setAnswers:()=>{}}));
  expect(html).toContain('Studio &lt;client&gt;');
  expect(html).toContain('Print / PDF');
  expect(html).toContain('Technical dependencies');
  expect(html).not.toContain('[object Object]');
});
