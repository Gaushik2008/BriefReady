import { mkdirSync,writeFileSync } from 'node:fs';
import { analyseFast } from '../src/engine/analyse.js';
import { createLoop, applyReply, currentRows } from '../src/engine/replyLoop.js';
import { createBrief } from '../src/engine/brief.js';
import { estimate } from '../src/plan.js';
import { changeReview, renderDocument, documents } from '../src/changes.js';
import { newProject, snapshot, comparisonFields } from '../src/projects.js';

const messages = ['Build a modern website quickly.',
  'Budget ₹50,000. Launch within six weeks. I need five pages and a contact form.',
  'Also add payments and an admin dashboard.',
  'Actually, the budget is ₹40,000. Payments can wait until phase two.'];
const result = analyseFast(messages[0]);
let loop = createLoop(result.rows,result.text);
const settings = {currency:'INR', rate:900};
const state = () => ({loop,result,settings,items:createBrief(currentRows(loop)),answers:{}});
let project = newProject('Orchid Studio',state());
for (const text of messages.slice(1)) {
  loop = applyReply(loop,text,analyseFast(text).rows);
  project = snapshot(project,state(),{approver:loop.replies.length===1?'Demo reviewer':''});
}
mkdirSync('demo3',{recursive:true});
function save(name,value) {
  writeFileSync('demo3/'+name,typeof value==='string'?value:JSON.stringify(value,null,2));
}
save('project.json',project);
save('conversation.txt',messages.join('\n\n'));
save('comparison.json',project.versions.map(v=>[v.id,comparisonFields(v.state)]));
const rows = currentRows(loop);
const model = changeReview(rows,loop,state(),project,estimate);
for(const title of documents) save(title.replaceAll(' ','-')+'.md',renderDocument(model,title,true));
save('scenarios.json',['full','mvp','phased'].map(scenario=>{
  const {cost,hours,days,blockers}=estimate(rows,loop,{...settings,scenario,phase:{admin:2}});
  return {scenario,cost,hours,days,blockers};
}));
