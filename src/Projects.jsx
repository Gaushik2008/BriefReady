import { useEffect, useState } from 'react';
import { download } from './download.js';
import { comparisonFields, listProjects, MAX_BYTES, newProject, parseProject, persist, snapshot } from './projects.js';

function backup(p) {
  download('BriefReady-project.json', 'application/json', JSON.stringify(p));
}

function History({ project, restore }) {
  const { versions } = project;
  const [left,setLeft] = useState(Math.max(1,versions.length-1));
  const [right,setRight] = useState(versions.length);
  const pair = [versions[left-1],versions[right-1]];
  const [a,b] = pair.map(v => comparisonFields(v.state));
  return <details className="mt-3">
    <summary className="cursor-pointer font-semibold">Version history · {versions.length}</summary>
    <div className="grid gap-3 sm:grid-cols-2">
      {pair.map((v,i) => <div key={i} className="min-w-0 space-y-2 py-2">
        <label>{i ? 'Compare with' : 'Compare version'}
          <select className="block w-full rounded border p-2" value={v.id}
            onChange={e => (i ? setRight : setLeft)(Number(e.target.value))}>
            {versions.map(x => <option key={x.id} value={x.id}>v{x.id} · {new Date(x.date).toLocaleString()} {x.approved && '· Approved'}</option>)}
          </select>
        </label>
        <p>{v.approved ? 'Approval recorded for ' + v.approver : 'Draft'} {v.restoredFrom && '· Restored from v' + v.restoredFrom}</p>
        <div className="flex flex-wrap gap-2">
          <button className="subtle-button" onClick={() => backup({...project,versions:versions.slice(0,v.id)})}>Export through v{v.id}</button>
          {v.id !== versions.length && <button className="subtle-button" onClick={() => restore(v.id)}>Restore v{v.id}</button>}
        </div>
      </div>)}
    </div>
    {Object.keys(a).map(k => <div className={'border-t p-2 ' + (a[k] !== b[k] ? 'bg-amber-50' : '')} key={k}>
      <strong>{k}{a[k] !== b[k] && ' · Changed'}</strong>
      <div className="grid grid-cols-2 gap-3 whitespace-pre-wrap">
        <span>{a[k] || '—'}</span><span>{b[k] || '—'}</span>
      </div>
    </div>)}
  </details>;
}

export default function Projects({state,onLoad,disabled,onProject}) {
  const [library,setLibrary] = useState([]);
  const [active,setActive] = useState(null);
  const [name,setName] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [approver,setApprover] = useState('');
  const dirty = state && JSON.stringify(state) !== JSON.stringify(active?.versions.at(-1).state);
  const replace = () => !dirty || window.confirm('Discard unsaved workspace changes?');

  useEffect(() => {
    let live = true;
    listProjects().then(data => { if (live) setLibrary(data); },
      () => { if (live) setMessage('Local storage unavailable. Use Export workspace to keep a copy.'); });
    return () => { live = false; };
  },[]);

  async function run(action) {
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage((error.message || 'Storage unavailable') + ' · Your workspace is still available. Export a backup before leaving.'); }
    finally { setBusy(false); }
  }
  function select(p,load = true) {
    setActive(p);
    setName(p?.name || '');
    setApprover('');
    onProject(p);
    if (load) onLoad(p ? structuredClone(p.versions.at(-1).state) : null);
  }
  async function write(p,open = false,load = false,remove = false) {
    const saved = await persist(p,remove);
    setLibrary(old => [...(saved ? [saved] : []), ...old.filter(x => x.id !== p.id)]);
    if (open || active?.id === p.id) select(saved,load);
    setMessage(remove ? 'Deleted from this browser.' : 'Saved locally · ' + saved.name + ' · v' + saved.versions.length);
  }
  function save(copy, approval = '') {
    return run(() => {
      const p = active && !copy ? snapshot({...active,name:name.trim()},state,{approver:approval}) : newProject(name,state);
      return write(p,true);
    });
  }
  function importFile(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !replace()) return;
    run(async () => {
      if (file.size > MAX_BYTES) throw new Error('Backups must be at most 10 MB.');
      const p = parseProject(await file.text());
      await write({...p,id:crypto.randomUUID(),token:undefined,archived:false},true,true);
    });
  }
  return <details className="panel no-print my-3 text-sm">
    <summary className="cursor-pointer font-semibold">Projects · {active?.name || 'Local workspace'} {dirty && '· Unsaved changes'}</summary>
    <fieldset disabled={busy || disabled} className="mt-3 min-w-0 space-y-3">
      <p>Save versions on this browser only. Clearing site data removes projects. Backups contain client text and history. Keep them private.</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0">Project name<input className="block w-full rounded border p-2" value={name} maxLength={100} onChange={e => setName(e.target.value)}/></label>
        <button className="subtle-button" disabled={!state || !name.trim()} onClick={() => save(false)}>{active ? 'Save version' : 'Save project'}</button>
        {active && <button className="subtle-button" disabled={!state || !name.trim()} onClick={() => save(true)}>Save as new project</button>}
        <button className="subtle-button" disabled={!state} onClick={() => run(() => backup(active ? (dirty ? snapshot(active,state) : active) : newProject(name.trim() || 'Workspace',state)))}>Export workspace</button>
        <button className="subtle-button" onClick={() => { if (replace()) select(null); }}>New project</button>
      </div>
      {!state && <p>Analyse a request to save your first version, or resume a project below.</p>}
      <label className="block">Import project as a copy<input className="block w-full py-2" type="file" accept=".json" onChange={importFile}/></label>
      {active && <>
        <p>Record an internal approval of the current workspace as a new baseline. This is not a digital signature.</p>
        <label>Approved by <input className="max-w-full rounded border p-2" maxLength={120} value={approver} onChange={e => setApprover(e.target.value)}/></label>
        <button className="subtle-button" disabled={!state || !approver.trim() || !name.trim()} onClick={() => save(false,approver)}>Record approval</button>
        <History key={active.token} project={active} restore={id => {
          if (window.confirm('Restore v'+id+' as a new draft? Unsaved edits will be replaced.')) run(() => write(snapshot(active,null,{restoredFrom:id}),true,true));
        }}/>
      </>}
      <div className="flex flex-wrap items-center justify-between"><strong>Saved projects</strong>
        <button className="subtle-button" onClick={() => run(async () => setLibrary(await listProjects()))}>Refresh list</button>
      </div>
      {library.map(p => p.corrupt ? <button key={p.id} className="subtle-button" onClick={() => backup(p.raw)}>Download unreadable record</button> :
        <div key={p.id} className="flex flex-wrap items-center gap-2 border-t py-2">
          <strong>{p.name} · v{p.versions.length} {p.archived && '· Archived'}</strong>
          {!p.archived && <button className="subtle-button" onClick={() => { if (replace()) select(p); }}>Resume</button>}
          <button className="subtle-button" onClick={() => {
            const title = window.prompt('Rename project',p.name)?.trim();
            if (title) run(() => write({...p,name:title}));
          }}>Rename</button>
          <button className="subtle-button" onClick={() => run(() => write({...p,id:crypto.randomUUID(),token:undefined,name:p.name.slice(0,93)+' (copy)',archived:false}))}>Duplicate</button>
          <button className="subtle-button" onClick={() => run(() => write({...p,archived:!p.archived}))}>{p.archived ? 'Unarchive' : 'Archive'}</button>
          <button className="subtle-button" onClick={() => backup(p)}>Export project</button>
          <button className="subtle-button" onClick={() => {
            if (window.confirm('Delete '+p.name+' and all saved versions from this browser?')) run(() => write(p,false,false,true));
          }}>Delete</button>
        </div>)}
    </fieldset>
    <p role="status">{message}</p>
  </details>;
}
