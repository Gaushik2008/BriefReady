import { describe,it,expect } from 'vitest';
import { analyseFast } from '../src/engine/analyse.js';
import { createLoop,applyReply } from '../src/engine/replyLoop.js';
import { createBrief } from '../src/engine/brief.js';
import { comparisonFields,newProject,parseProject,snapshot } from '../src/projects.js';

function workspace() {
  const result = analyseFast('Build five pages. Budget ₹50,000.');
  return {result,loop:createLoop(result.rows,result.text),items:createBrief(result.rows),settings:{team:2},answers:{}};
}
describe('local project history',()=>{
  it('isolates approvals, compare fields and restored drafts across backup round trips',()=>{
    const state = workspace();
    const first = newProject('Site',state);
    const approved = snapshot(first,state,{approver:'Client'});
    const text = 'Actually budget ₹40,000. Also add payments.';
    state.loop = applyReply(state.loop,text,analyseFast(text).rows);
    state.settings.team = 5;
    const draft = snapshot(approved,state);
    const restored = snapshot(draft,null,{restoredFrom:2});
    const versions = parseProject(JSON.stringify(restored)).versions;
    expect(first.versions).toHaveLength(1);
    expect(versions.map(v=>v.approved)).toEqual([false,true,false,false]);
    expect(versions[1].approver).toBe('Client');
    expect(versions[3].state).toEqual(versions[1].state);
    expect(versions[3].state.settings.team).toBe(2);
    expect(comparisonFields(versions[2].state).Budget).toContain('40,000');
    expect(comparisonFields(versions[1].state).Budget).toContain('50,000');
    expect(comparisonFields(versions[2].state).Source).toBe(text);
  });
  it('migrates a single dated workspace without inventing approvals',()=>{
    const p = parseProject(JSON.stringify({schema:1,name:'Legacy',date:new Date(),state:workspace()}));
    expect(p.schema).toBe(2);
    expect(p.versions[0].approved).toBe(false);
  });
  it.each([p=>p.schema++,p=>p.versions[0].id++,p=>p.versions[0].approved=true,
    p=>p.versions[0].state.loop.base.find(r=>r.id==='budget').quote='₹80,000',
    p=>p.versions[0].state.loop.base.pop(),p=>p.versions[0].state.items.push({}),
    p=>p.versions[0].state.loop.changes.push({}),p=>p.versions[0].state.settings.constructor='bad'
  ])('rejects damaged backup %#',mutate=>{
    const p = newProject('Site',workspace());
    mutate(p);
    expect(()=>parseProject(JSON.stringify(p))).toThrow();
  });
});
