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
import { analyse } from './engine/analyse.js';
import { createBrief, updateDraft } from './engine/brief.js';
import { buildQuestions } from './engine/questions.js';
import { buildReadings } from './engine/readings.js';
import { applyReply, auditTrail, createLoop, currentRows, resolveConflict, statusesOf, toggleChange } from './engine/replyLoop.js';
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
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null); // first analysis: notice, dropped count
  const [loop, setLoop] = useState(null);
  const [draft, setDraft] = useState(() => ({ items: [], history: new Map() }));
  const brief = draft.items;
  const [replyError, setReplyError] = useState(null);
  const [replyNotice, setReplyNotice] = useState(null);
  const resultsRef = useRef(null);
  const inputRef = useRef(null);
  const inFlight = useRef(false);
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);

  const rows = useMemo(() => (loop ? currentRows(loop) : []), [loop]);
  const { counts, risk } = useMemo(() => (loop ? summarise(rows) : {}), [loop, rows]);
  const trail = useMemo(() => (loop ? auditTrail(loop) : []), [loop]);
  // The project type comes from the original request; topics are checked against everything the client has said.
  const allText = useMemo(() => [result?.text ?? '', ...(loop?.replies ?? []).map((r) => r.text)].join('\n'), [result, loop]);
  const type = useMemo(() => (result ? detectProjectType(result.text) : null), [result]);
  const topics = useMemo(() => (type ? coverTopics(allText, type.id) : []), [type, allText]);
  const conflicts = useMemo(
    () => (result ? internalConflicts(result.text).filter(({ decision }) => !rows.some((row) =>
      row.id === decision && row.status === 'confirmed' && row.source === 'reply')) : []),
    [result, rows],
  );
  const questions = useMemo(() => buildQuestions(rows, [...conflictQuestions(conflicts), ...topicQuestions(topics)]), [rows, topics, conflicts]);
  const factors = useMemo(() => riskFactors(rows), [rows]);
  const boundaries = useMemo(
    () => (loop ? buildScopeBoundaries({ rows, texts: [result?.text ?? '', ...loop.replies.map((r) => r.text)], newScope: loop.replies.flatMap((r) => r.newScope ?? []) }) : null),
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
    if (result) resultsRef.current?.focus();
  }, [result]);

  useEffect(() => {
    if (!result) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [result]);

  function changeLoop(next) {
    setLoop(next);
    setDraft((current) => updateDraft(current, currentRows(next)));
  }

  async function run(text) {
    if (inFlight.current) return;
    if (result && !window.confirm('Replace this analysis and its draft, replies and audit history?')) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    setReplyError(null);
    try {
      const r = await analyse(text);
      if (result && r.notice && !window.confirm('AI is unavailable. Replace the current draft with rules-only results?')) {
        setError('AI is unavailable. Your current draft is still open. You can retry this request.');
        return;
      }
      setResult(r);
      setLoop(createLoop(r.rows, r.text));
      setDraft({ items: createBrief(r.rows), history: new Map() });
      setReplyNotice(null);
      setTab('overview');
      setEditing(false);
    } catch (e) {
      setError(e.message || 'Something went wrong. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function reply(text) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setReplyError(null);
    setReplyNotice(null);
    try {
      const r = await analyse(text);
      changeLoop(applyReply(loop, r.text, r.rows));
      setReplyNotice(r.notice ?? 'Reply reviewed. See the audit trail for changes.');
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
    setResult(null);
    setLoop(null);
    setDraft({ items: [], history: new Map() });
    setEditing(false);
    setError(null);
    setReplyError(null);
    setReplyNotice(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'questions', label: 'Questions', badge: loop ? questions.length + pendingConflicts.length : null },
    { id: 'brief', label: 'Brief', badge: loop ? `${readiness.percent}%` : null },
    { id: 'scope', label: 'Scope' },
    { id: 'details', label: 'Details' },
  ];
  const go = (id) => {
    setTab(id);
    document.getElementById('tab-' + id)?.focus();
  };
  const NextButton = ({ to, children }) => (
    <div className="no-print flex justify-end border-t border-slate-200 pt-6">
      <button type="button" onClick={() => go(to)} className="rounded bg-accent px-5 py-2.5 font-medium text-white">{children}</button>
    </div>
  );

  return (
    <>
      <a href={loop ? '#results' : '#request'} className="skip-link">
        {loop ? 'Skip to results' : 'Skip to client request'}
      </a>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8">
        <header className="masthead no-print">
          <p className="brand"><span aria-hidden="true">B</span>BriefReady</p>
          {loop && <button type="button" className="subtle-button" disabled={busy} onClick={reset}>New analysis</button>}
        </header>

        {loop && (
          <div className="no-print mt-5 flex items-center gap-3 border-b border-slate-200 pb-3 text-sm">
            <h1 className="sr-only">Project brief workspace</h1>
            <span className="shrink-0 font-semibold text-ink">Request</span>
            <span className="min-w-0 flex-1 truncate font-serif text-base text-slate-600">{result?.text}</span>
            <button type="button" disabled={busy} aria-expanded={editing} aria-controls="request-box" onClick={() => setEditing((v) => !v)} className="subtle-button shrink-0">
              {editing ? 'Close' : 'Edit request'}
            </button>
          </div>
        )}

        <div id="request-box" hidden={Boolean(loop) && !editing} className={loop ? 'no-print mt-6' : 'no-print intake-layout'}>
          {!loop && (
            <div className="intake-copy">
              <h1>Know what’s agreed before you quote.</h1>
              <p>Turn a client request into a brief you can check against their words, with the questions you still need to ask.</p>
              <p className="intake-principle">No quote, no guess.</p>
            </div>
          )}
          <RequestInput key={result ? 'existing' : 'initial'} initialText={result?.text} inputRef={inputRef} onSubmit={run} busy={busy} />
        </div>

        {!loop && (
          <ol className="no-print step-list">
            {[
              ['Paste', 'A line or two from an email, WhatsApp message or call notes.'],
              ['Read', 'What was stated, what is vague and what was never said, each tied to the client\'s own words.'],
              ['Ask', 'Send the questions, paste the reply, and watch the brief firm up. Changes and conflicts are flagged, never silent.'],
            ].map(([t, d], i) => (
              <li key={t}>
                <h2 className="text-lg font-bold text-ink"><span aria-hidden="true">{i + 1}. </span>{t}</h2>
                <p className="mt-1 text-sm text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4 space-y-3">
          {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
          {result?.notice && <p role="status" className="rounded border border-yellow-400 bg-yellow-50 px-3 py-2 text-yellow-900">{result.notice}</p>}
          {busy && !loop && <p role="status" className="text-sm text-slate-600">Reading the request...</p>}
        </div>

        <div id="results" ref={resultsRef} tabIndex={-1} className="outline-none">
          {loop && (
            <>
              <SummaryStrip risk={risk} counts={counts} readiness={readiness} />
              <Tabs tabs={tabs} active={tab} onChange={setTab} label="Workflow" />

              {/* Essentials: read it, ask about it, send the brief. */}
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
                <ReplyLoop error={replyError} notice={replyNotice} trail={trail} busy={busy} onReply={reply} onToggle={(id) => changeLoop(toggleChange(loop, id))} onResolve={(id, choice) => changeLoop(resolveConflict(loop, id, choice))} />
                <NextButton to="brief">Next: the brief</NextButton>
              </div>

              <div role="tabpanel" id="panel-brief" aria-labelledby="tab-brief" hidden={tab !== 'brief'} className="space-y-8 pt-8">
                {clientDoc && <ClientBrief doc={clientDoc} onMarkdown={() => download('briefready-client-brief.md', 'text/markdown', toClientMarkdown(clientDoc))} />}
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
                <RiskFactors factors={factors} />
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
