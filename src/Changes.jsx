import { useState } from 'react';
import { estimate } from './plan.js';
import { download } from './download.js';
import { changeReview, dispositions, documents, groups, documentSections, renderDocument } from './changes.js';

function printReport(title, sections, heading) {
  const page = window.open('', '_blank');
  if (!page) throw new Error('Allow pop-ups to print this document.');
  page.opener = null;
  const doc = page.document;
  doc.title = title;
  doc.body.style.cssText = 'font:11pt/1.55 system-ui;color:#162344;overflow-wrap:anywhere;max-width:46rem;margin:auto';
  function append(tag,text) {
    const el = doc.createElement(tag);
    el.textContent = text;
    el.style.breakAfter = tag.startsWith('h') ? 'avoid' : 'auto';
    doc.body.append(el);
  }
  append('h1',title);
  append('p',heading);
  for (const [name,lines] of sections) {
    append('h2',name);
    for (const line of lines.length ? lines : ['None recorded']) append('div',line);
  }
  page.print();
}

export default function Changes({rows,loop,state,project,setAnswers}) {
  const [title,setTitle] = useState('Change request');
  const [message,setMessage] = useState('');
  const model = changeReview(rows,loop,state,project,estimate);
  const {questions,changes,baseline,approval,version,name} = model;
  const sections = documentSections(model,title);
  const active = questions.filter(q=>q.active);
  const date = new Date().toISOString().slice(0,10);
  const heading = [name,version,date].join(' · ');
  function send(format) {
    try {
      setMessage('');
      if(format==='print') return printReport(title,sections,heading);
      const md = format==='md';
      download(title+'-'+date+'.'+format,md?'text/markdown':'text/plain',renderDocument(model,title,md,date));
      setMessage('Download requested.');
    } catch {
      setMessage('Could not open the report. Check browser permissions or copy the preview.');
    }
  }
  function question(q) {
    return <div key={q.id} className="flex flex-wrap items-center gap-3 border-t py-3">
      <div className="min-w-0 flex-1 basis-56">{q.text}
        {q.why && <p className="text-sm text-slate-600">{q.why}</p>}
      </div>
      <select className="min-h-11 rounded border p-2" aria-label={'Status for '+q.text} value={q.status}
        onChange={e=>setAnswers({...state.answers,[q.id]:e.target.value})}>
        {dispositions.map(d=><option key={d}>{d}</option>)}
      </select>
    </div>;
  }
  return <div className="space-y-6">
    <section className="panel space-y-3">
      <h2 className="text-2xl">Scope impact</h2>
      <p>{baseline} → {version} · {approval}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {[model.before,model.now].map(({plan,risk,readiness},i)=><div key={i} className="rounded-lg bg-slate-50 p-4">
          <h3 className="font-semibold">{i?'Proposed':'Baseline'}</h3>
          <p>{plan.currency} {plan.cost.join('–')} · {plan.hours.join('–')} h · {plan.days.join('–')} days</p>
          <p>Risk {risk}/100 · Readiness {readiness.percent}%</p>
        </div>)}
      </div>
      <p className="text-sm text-slate-600">Both estimates use current assumptions. Review new scope before approving a revised baseline.</p>
      {changes.length ? changes.map((line,i)=><p key={i}>{line}</p>) : <p>No scope or decision changes detected.</p>}
      {model.now.plan.recommendations.map((line,i)=><p key={i}>{line}</p>)}
    </section>
    <section className="panel space-y-4">
      <h2 className="text-2xl">Adaptive questions · {active.length} open</h2>
      <p>Marking a question answered removes it from the outgoing list. Add the client’s reply to update requirements.</p>
      {groups.map(group=>{
        const list = active.filter(q=>q.group===group);
        return list.length ? <div key={group}><h3 className="font-semibold">{group}</h3>{list.map(question)}</div> : null;
      })}
      {questions.length>active.length && <details><summary className="cursor-pointer py-3">Answered, deferred or irrelevant ({questions.length-active.length})</summary>
        {questions.filter(q=>!q.active).map(question)}</details>}
    </section>
    <section className="panel space-y-4">
      <h2 className="text-2xl">Versioned documents</h2>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Document type" className="min-h-11 max-w-full rounded border p-2" value={title} onChange={e=>{setTitle(e.target.value);setMessage('');}}>
          {documents.map(d=><option key={d}>{d}</option>)}
        </select>
        {Object.entries({md:'Markdown',txt:'Plain text',print:'Print / PDF'}).map(([id,label])=>
          <button type="button" key={id} className="subtle-button" onClick={()=>send(id)}>{label}</button>)}
      </div>
      <p role="status">{message}</p>
      <article className="report-preview">
        <header><h3>{title}</h3><p>{heading}</p></header>
        {sections.map(([label,lines]) => (
          <section key={label}>
            <h4>{label === title ? 'Summary' : label}</h4>
            {lines.length ? <ul>{lines.map((line,i) => <li key={i}>{line}</li>)}</ul>
              : <p className="text-slate-500">None recorded</p>}
          </section>
        ))}
      </article>
    </section>
  </div>;
}
