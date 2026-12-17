import Projects from './Projects.jsx';
import Review from './Review.jsx';
import Plan from './Plan.jsx';
import Changes from './Changes.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import RequestInput from './components/RequestInput.jsx';
import AnnotatedRequest from './components/AnnotatedRequest.jsx';
import RiskMeter from './components/RiskMeter.jsx';
import DecisionTable from './components/DecisionTable.jsx';
import BriefEditor from './components/BriefEditor.jsx';
import QuestionList from './components/QuestionList.jsx';
import Readings from './components/Readings.jsx';
import ProjectChecklist from './components/ProjectChecklist.jsx';
import RiskFactors from './components/RiskFactors.jsx';
import { detectProjectType, coverTopics, topicQuestions } from './engine/projectTypes.js';
import { riskFactors } from './engine/evidence.js';
import { assessReadiness } from './engine/readiness.js';
import { buildClientBrief, toClientMarkdown } from './engine/clientBrief.js';
import Tabs from './components/Tabs.jsx';
import SummaryStrip from './components/SummaryStrip.jsx';
import ReadinessPanel from './components/ReadinessPanel.jsx';
import ClientBrief from './components/ClientBrief.jsx';
import ReplyLoop from './components/ReplyLoop.jsx';
import DownloadBrief from './components/DownloadBrief.jsx';
import { buildExport } from './engine/exportBrief.js';
import { analyse, analyseFast, clearAnalysisCache } from './engine/analyse.js';
import WaitingAnalysis from './components/WaitingAnalysis.jsx';
import { createBrief, updateDraft } from './engine/brief.js';
import { buildQuestions } from './engine/questions.js';
import { buildReadings } from './engine/readings.js';
import { applyReply, auditTrail, createLoop, currentRows, resolveConflict, statusesOf, toggleChange, scopeState } from './engine/replyLoop.js';
import { buildScopeBoundaries } from './engine/scopeBoundaries.js';
import { acceptanceCriteria } from './engine/acceptance.js';
import ScopePanel from './components/ScopePanel.jsx';
import { conflictQuestions, internalConflicts } from './engine/conflicts.js';
import { computeRisk } from './engine/risk.js';
import { download } from './download.js';

function summarise(rows) {
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const r of rows) counts[r.status]++;
  return { counts, risk: computeRisk(statusesOf(rows)) };
}

export default function App() {
  const [busy, setBusy] = useState(false);
  const [analysis, setAnalysis] = useState(null); // { text } while the automatic AI analysis is running
  const abortRef = useRef(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null); // first analysis: notice, dropped count
  const [loop, setLoop] = useState(null);
  const [draft, setDraft] = useState(() => ({ items: [], history: new Map() }));
  const brief = draft.items;
  const [replyError, setReplyError] = useState(null);
  const [replyNotice, setReplyNotice] = useState(null);
  const resultsRef = useRef(null);
  const inputRef = useRef(null);
  const firstResult = useRef(false);
  const inFlight = useRef(false);
  const runToken = useRef(0);
  const [ai, setAi] = useState('idle'); // idle | running | done | failed
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);

  const rows = useMemo(() => (loop ? currentRows(loop) : []), [loop]);
  const { counts, risk } = useMemo(() => (loop ? summarise(rows) : {}), [loop, rows]);
  const trail = useMemo(() => (loop ? auditTrail(loop) : []), [loop]);
  // The project type comes from the original request; topics are checked against everything the client has said.
  const allText = useMemo(() => [result?.text ?? '', ...(loop?.replies ?? []).map((r) => r.text)].join('\n'), [result, loop]);
  const type = useMemo(() => (result ? detectProjectType(result.text) : null), [result]);
  const topics = useMemo(() => (type ? coverTopics(allText, type.id) : []), [type, allText]);
  const conflicts = useMemo(() => (result ? internalConflicts(result.text) : []), [result]);
  const questions = useMemo(() => buildQuestions(rows, [...conflictQuestions(conflicts), ...topicQuestions(topics)]), [rows, topics, conflicts]);
  const factors = useMemo(() => riskFactors(rows), [rows]);
  const boundaries = useMemo(
    () => (loop ? buildScopeBoundaries({ rows, texts: [result?.text ?? '', ...loop.replies.map((r) => r.text)], ...scopeState(loop) }) : null),
    [loop, rows, result],
  );
  const criteria = useMemo(() => acceptanceCriteria(rows), [rows]);
  const pendingConflicts = useMemo(() => (loop?.conflicts ?? []).filter((c) => !c.resolved).map((c) => ({ decision: c.decision })), [loop]);
  const readiness = useMemo(
    () => assessReadiness({ rows, topics, conflicts: [...conflicts.map((c) => ({ decision: c.decision })), ...pendingConflicts] }),
    [rows, topics, conflicts, pendingConflicts],
  );
  const clientDoc = useMemo(
    () => (boundaries ? buildClientBrief({ request: result?.text ?? '', rows, boundaries, criteria, topics, generatedAt: new Date().toISOString().slice(0, 10) }) : null),
    [boundaries, result, rows, criteria, topics],
  );

  // After the first analysis, move focus to the results so keyboard and screen-reader users land on them.
  useEffect(() => {
    if (loop && !firstResult.current) {
      firstResult.current = true;
      resultsRef.current?.focus();
    }
    if (!loop) firstResult.current = false;
  }, [loop]);

  const [settings,setSettings] = useState({});
  const [answers,setAnswers] = useState({});
  const [project,onProject] = useState(null);
  const [projectEpoch,resetManager] = useState(0);
  const [session,setSession] = useState(0);
  const state = useMemo(() => loop ? {result,loop,items:draft.items,settings,answers} : null,
    [result,loop,draft.items,settings,answers]);

  function applySaved(saved) {
    setSettings(saved?.settings ?? {});
    setAnswers(saved?.answers ?? {});
    setLoop(saved?.loop ?? null);
    setResult(saved?.result ?? null);
    setDraft({items:saved?.items ?? [],history:new Map()});
    setEditing(false);
    setTab('overview');
    setError(null);
    setReplyError(null);
    setReplyNotice(null);
    setAi('idle');
    setBusy(false);
    inFlight.current = false;
    if (!saved) onProject(null);
  }

  function loadProject(saved) {
    clearAnalysisCache();
    runToken.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setAnalysis(null);
    setSession(n => n+1);
    applySaved(saved);
  }

  function changeLoop(next) {
    setLoop(next);
    setDraft((current) => updateDraft(current, currentRows(next)));
  }

  // Automatic analysis: Analyze request starts AI inference at once. Requirements stay Waiting while it runs.
  // If AI fails, the clearly labelled local analysis replaces it. Responses from older requests are ignored.
  function run(text) {
    if (inFlight.current) return;
    setError(null);
    setReplyError(null);
    setReplyNotice(null);
    let fast;
    try {
      fast = analyseFast(text);
    } catch (e) {
      setError(e.message || 'Something went wrong. Try again.');
      return;
    }
    if (loop && !window.confirm('Replace this analysis and its draft, replies and audit history?')) return;
    const previous = loop ? { state, ai } : null;
    loadProject(null);
    resetManager(n => n+1);
    const token = ++runToken.current;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    inFlight.current = true;
    setAnalysis({ text: fast.text });
    setBusy(true);
    setAi('running');
    analyse(fast.text, { signal: ctrl.signal }).then((full) => {
      if (token !== runToken.current) return;
      const shown = full.notice ? fast : full;
      setResult(shown);
      setLoop(createLoop(shown.rows, shown.text));
      setDraft({ items: createBrief(shown.rows), history: new Map() });
      setTab('overview');
      setEditing(false);
      setAi(full.notice ? 'failed' : 'done');
      setAnalysis(null);
    }).catch((e) => {
      if (token !== runToken.current || e?.name === 'AbortError') return;
      setAnalysis(null);
      if (previous) {
        applySaved(previous.state);
        setAi(previous.ai);
      }
      setError(e.message || 'The analysis could not finish. The request is still in the box, so you can try again.');
    }).finally(() => {
      if (token === runToken.current) { inFlight.current = false; setBusy(false); abortRef.current = null; }
    });
  }

  function cancelAnalysis() {
    runToken.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    inFlight.current = false;
    setAnalysis(null);
    setBusy(false);
    setAi('idle');
    setError(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  useEffect(() => () => abortRef.current?.abort(), []);

  async function reply(text) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setReplyError(null);
    setReplyNotice(null);
    try {
      const r = analyseFast(text); // same rules, keywords and validator, run against the reply text; instant
      changeLoop(applyReply(loop, text.trim(), r.rows));
      setReplyNotice('Reply reviewed. See the audit trail for changes.');
      return true;
    } catch (e) {
      setReplyError(e.message || 'Could not read the reply. Try again.');
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function reset() {
    if (inFlight.current || !window.confirm('Start over and clear this draft, replies and audit history?')) return;
    loadProject(null);
    resetManager(n=>n+1);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'questions', label: 'Questions', badge: loop ? questions.length + pendingConflicts.length : null },
    { id: 'brief', label: 'Brief', badge: loop ? `${readiness.percent}%` : null },
    { id: 'scope', label: 'Scope' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'plan', label: 'Feasibility' },
    { id: 'changes', label: 'Changes & reports' },
    { id: 'details', label: 'Details' },
  ];
  const go = (id) => {
    setTab(id);
    document.getElementById('results')?.scrollIntoView({ block: 'start' });
  };
  const NextButton = ({ to, children }) => (
    <div className="no-print flex justify-end border-t border-slate-200 pt-6">
      <button type="button" onClick={() => go(to)} className="rounded bg-accent px-5 py-2.5 font-medium text-white">{children}</button>
    </div>
  );

  return (
    <>
      <a href={loop ? '#results' : '#request'} className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-slate-900">
        Skip to {loop ? 'results' : 'client request'}
      </a>
      <main className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:px-8">
        <header className="no-print">
          <h1 className={`font-serif font-bold tracking-tight text-ink ${loop ? 'text-3xl' : 'text-5xl'}`}>BriefReady</h1>
          {!loop && (
            <>
              <p className="mt-2 font-serif text-2xl text-accent">Most tools fill in the blanks. BriefReady refuses to.</p>
              <p className="mt-4 max-w-2xl text-lg text-ink">
                Paste a vague client request. See what they actually said, in their own words, what is vague, and what they never mentioned.
              </p>
            </>
          )}
        </header>
        <div className="no-print mt-4">
          <Projects key={projectEpoch} state={state} onLoad={loadProject} disabled={busy} onProject={onProject} />
        </div>

        {loop && (
          <div className="no-print mt-4 flex flex-wrap items-center gap-3 border-b border-slate-200 pb-3 text-sm">
            <span className="shrink-0 font-semibold text-ink">Request</span>
            <span className="min-w-0 flex-1 truncate font-serif text-base text-slate-600">{result?.text}</span>
            <button type="button" aria-expanded={editing} aria-controls="request-box" onClick={() => setEditing((v) => !v)} className="min-h-11 shrink-0 rounded border border-slate-400 bg-white px-3 py-2 text-ink hover:border-accent">
              {editing ? 'Close' : 'Edit request'}
            </button>
            <button type="button" onClick={reset} disabled={busy} className="min-h-11 shrink-0 rounded border border-slate-400 bg-white px-3 py-2 text-ink hover:border-accent disabled:opacity-50">Start new</button>
          </div>
        )}

        <div id="request-box" hidden={Boolean(loop) && !editing} className="no-print mt-6">
          <RequestInput key={result?.text ?? 'new'} initialText={editing ? result?.text ?? '' : ''} inputRef={inputRef} onSubmit={run} busy={busy} />
        </div>

        {analysis && !loop && <WaitingAnalysis text={analysis.text} onCancel={cancelAnalysis} />}

        {!loop && (
          <ol className="no-print mt-10 grid gap-6 border-t border-slate-200 pt-6 sm:grid-cols-3">
            {[
              ['Paste', 'A line or two from an email, WhatsApp message or call notes.'],
              ['Read', 'What was stated, what is vague and what was never said, each tied to the client\'s own words.'],
              ['Ask', 'Send the questions, paste the reply, and watch the brief firm up. Changes and conflicts are flagged, never silent.'],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="font-serif text-4xl font-bold text-accent" aria-hidden="true">{i + 1}</span>
                <h2 className="mt-1 font-serif text-xl font-bold text-ink">{t}</h2>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4 space-y-3">
          {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
          {loop && (
            <p className="no-print text-sm text-slate-600" role="status">
              {ai === 'running' ? 'Analysing with AI…' : ai === 'done' ? 'Read by AI, then checked against the client\'s exact words.' : ai === 'failed' ? 'AI read was not available, so this is the locally analysed read of the exact words. Nothing unquoted is shown.' : ''}
            </p>
          )}
        </div>

        <div id="results" ref={resultsRef} tabIndex={-1} className="outline-none">
          {loop && (
            <>
              <SummaryStrip risk={risk} counts={counts} readiness={readiness} />
              <Tabs key={session} tabs={tabs} active={tab} onChange={setTab} label="Workflow" />

              {/* Essentials: read it, ask about it, send the brief. */}
              <div key={session} className="break-words">
                <section id="panel-evidence" role="tabpanel" aria-labelledby="tab-evidence" hidden={tab !== 'evidence'}>
                  {tab === 'evidence' && <Review {...{loop,rows,result}} />}
                </section>
                <section id="panel-plan" role="tabpanel" aria-labelledby="tab-plan" hidden={tab !== 'plan'}>
                  {tab === 'plan' && <Plan {...{rows,loop,settings,setSettings}} />}
                </section>
                <section id="panel-changes" role="tabpanel" aria-labelledby="tab-changes" hidden={tab !== 'changes'}>
                  {tab === 'changes' && <Changes {...{rows,loop,state,project,setAnswers}} />}
                </section>
              </div>
              <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" hidden={tab !== 'overview'} className="space-y-8 pt-8">
                {conflicts.length > 0 && (
                  <section role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-900" aria-labelledby="conflict-title">
                    <h2 id="conflict-title" className="font-semibold">The request contradicts itself</h2>
                    <ul className="mt-1 list-disc pl-5">
                      {conflicts.map((c) => (
                        <li key={c.id}>
                          {c.label}: {c.quotes.map((q, i) => (<span key={q}>{i > 0 && ' and '}<q>{q}</q></span>))}. Ask which applies before quoting.
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <AnnotatedRequest text={result?.text ?? ''} rows={rows} showBlanks={false} />
                <DecisionTable rows={rows} droppedCount={result?.droppedCount ?? 0} />
                <NextButton to="questions">Next: questions for the client</NextButton>
              </div>

              <div role="tabpanel" id="panel-questions" aria-labelledby="tab-questions" hidden={tab !== 'questions'} className="space-y-8 pt-8">
                <QuestionList questions={questions} />
                <ReplyLoop key={session} error={replyError} notice={replyNotice} trail={trail} busy={busy} onReply={reply} onToggle={(id) => changeLoop(toggleChange(loop, id))} onResolve={(id, choice) => changeLoop(resolveConflict(loop, id, choice))} />
                <NextButton to="brief">Next: the brief</NextButton>
              </div>

              <div role="tabpanel" id="panel-brief" aria-labelledby="tab-brief" hidden={tab !== 'brief'} className="space-y-8 pt-8">
                {clientDoc && <ClientBrief doc={clientDoc} onMarkdown={() => download('briefready-client-brief.md', toClientMarkdown(clientDoc))} />}
                <DownloadBrief
                  data={buildExport({
                    request: result?.text ?? '',
                    rows,
                    risk,
                    brief,
                    questions,
                    trail,
                    boundaries,
                    criteria,
                    generatedAt: new Date().toISOString().slice(0, 10),
                  })}
                />
              </div>

              {/* Everything else, one click away. */}
              <div role="tabpanel" id="panel-scope" aria-labelledby="tab-scope" hidden={tab !== 'scope'} className="space-y-8 pt-8">
                {boundaries && <ScopePanel boundaries={boundaries} criteria={criteria} />}
                <BriefEditor brief={brief} onChange={(items) => setDraft((current) => ({ ...current, items }))} />
              </div>

              <div role="tabpanel" id="panel-details" aria-labelledby="tab-details" hidden={tab !== 'details'} className="space-y-8 pt-8">
                <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
                  <RiskMeter counts={counts} risk={risk} />
                  <ReadinessPanel readiness={readiness} />
                </div>
                <RiskFactors factors={factors} topics={topics} />
                <Readings readings={buildReadings(rows)} />
                <ProjectChecklist type={type} topics={topics} />
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
