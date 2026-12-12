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
import ReadinessPanel from './components/ReadinessPanel.jsx';
import ClientBrief from './components/ClientBrief.jsx';
import ReplyLoop from './components/ReplyLoop.jsx';
import DownloadBrief from './components/DownloadBrief.jsx';
import { buildExport } from './engine/exportBrief.js';
import { analyse } from './engine/analyse.js';
import { createBrief, mergeBrief } from './engine/brief.js';
import { buildQuestions } from './engine/questions.js';
import { buildReadings } from './engine/readings.js';
import { applyReply, auditTrail, createLoop, currentRows, resolveConflict, statusesOf, toggleChange } from './engine/replyLoop.js';
import { buildScopeBoundaries } from './engine/scopeBoundaries.js';
import { acceptanceCriteria } from './engine/acceptance.js';
import ScopePanel from './components/ScopePanel.jsx';
import { conflictQuestions, internalConflicts } from './engine/conflicts.js';
import { computeRisk } from './engine/risk.js';

function downloadText(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
  const el = document.createElement('a');
  el.href = url;
  el.download = name;
  document.body.appendChild(el);
  el.click();
  el.remove();
  URL.revokeObjectURL(url);
}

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
  const [brief, setBrief] = useState([]);
  const [replyError, setReplyError] = useState(null);
  const resultsRef = useRef(null);
  const firstResult = useRef(false);
  const inFlight = useRef(false);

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
    if (loop && !firstResult.current) {
      firstResult.current = true;
      resultsRef.current?.focus();
    }
    if (!loop) firstResult.current = false;
  }, [loop]);

  function changeLoop(next) {
    setLoop(next);
    setBrief((old) => mergeBrief(old, currentRows(next)));
  }

  async function run(text) {
    if (inFlight.current) return; // ignore a second click while a request is running
    inFlight.current = true;
    setBusy(true);
    setError(null);
    setReplyError(null);
    try {
      const r = await analyse(text);
      setResult(r);
      setLoop(createLoop(r.rows, r.text));
      setBrief(createBrief(r.rows));
    } catch (e) {
      setResult(null);
      setLoop(null);
      setBrief([]);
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
    try {
      const r = await analyse(text); // same rules + validator, run against the reply text
      changeLoop(applyReply(loop, text.trim(), r.rows));
      return true;
    } catch (e) {
      setReplyError(e.message || 'Could not read the reply. Try again.');
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <a href="#results" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-slate-900">
        Skip to results
      </a>
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8 sm:px-8">
      <header>
        <h1 className="text-5xl font-bold tracking-tight text-ink">BriefReady</h1>
        <p className="mt-2 font-serif text-xl text-accent">Most tools fill in the blanks. BriefReady refuses to.</p>
      </header>

      <RequestInput onSubmit={run} busy={busy} />

      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
      {result?.notice && <p role="status" className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">{result.notice}</p>}

      {busy && !loop && <p role="status" className="text-sm text-stone-600">Reading the request...</p>}
      <div id="results" ref={resultsRef} tabIndex={-1} className="space-y-8 outline-none">
      {loop && (
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <AnnotatedRequest text={result?.text ?? ''} rows={rows} />
          <RiskMeter counts={counts} risk={risk} />
        </div>
      )}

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
      {loop && <DecisionTable rows={rows} droppedCount={result?.droppedCount ?? 0} />}
      {loop && <ReadinessPanel readiness={readiness} />}
      {loop && <RiskFactors factors={factors} />}
      {loop && <ProjectChecklist type={type} topics={topics} />}
      {loop && <Readings readings={buildReadings(rows)} />}
      {loop && <QuestionList questions={questions} />}
      {loop && <ReplyLoop error={replyError} trail={trail} busy={busy} onReply={reply} onToggle={(id) => changeLoop(toggleChange(loop, id))} onResolve={(id, choice) => changeLoop(resolveConflict(loop, id, choice))} />}
      {loop && clientDoc && <ClientBrief doc={clientDoc} onMarkdown={() => downloadText('briefready-client-brief.md', toClientMarkdown(clientDoc))} />}
      {loop && boundaries && <ScopePanel boundaries={boundaries} criteria={criteria} />}
      {loop && <BriefEditor brief={brief} onChange={setBrief} />}
      {loop && (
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
      )}
      </div>
    </main>
    </>
  );
}
