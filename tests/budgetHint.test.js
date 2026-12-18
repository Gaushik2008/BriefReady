import {it,expect} from 'vitest';
import {analyseFast} from '../src/engine/analyse.js';
import {createLoop,currentRows,applyReply} from '../src/engine/replyLoop.js';
import {buildQuestions} from '../src/engine/questions.js';
import {estimate} from '../src/plan.js';
import {buildClientBrief} from '../src/engine/clientBrief.js';

it.each(['30 thousand budget','budget is 30000','30k budget','Budget 30,000'])('asks only for missing currency: %s',text=>{
  const {rows}=analyseFast(text);
  expect(rows[4].status).toBe('unclear');
  expect(buildQuestions(rows).find(q=>q.id==='budget').text).toMatch(/currency.*30,000/);
  const doc=buildClientBrief({request:text,rows,boundaries:{included:[],excluded:[],needsAgreement:[]}});
  expect(doc.unclear.find(x=>x.label==='Budget').hint).toContain('30,000');
  const loop=applyReply(createLoop(rows,text),'INR',analyseFast('INR').rows);
  expect(currentRows(loop)[4].status).toBe('confirmed');
  expect(estimate(currentRows(loop),loop,{currency:'INR'}).budget).toBe(30000);
});
it.each(['₹30 thousand','30 thousand rupees','₹30000 budget','INR 30k'])('preserves amount: %s',text=>{
  const {rows}=analyseFast(text);
  expect(estimate(rows,createLoop(rows,text),{currency:'INR'}).budget).toBe(30000);
});
it('ignores traffic figures',()=>expect(analyseFast('30 thousand users').statuses.budget).toBe('missing'));
