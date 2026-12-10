import { useEffect, useMemo, useRef, useState } from 'react';
import RequestInput from './components/RequestInput.jsx';
import DecisionTable from './components/DecisionTable.jsx';
import BriefEditor from './components/BriefEditor.jsx';
import QuestionList from './components/QuestionList.jsx';
import Readings from './components/Readings.jsx';
import ReplyLoop from './components/ReplyLoop.jsx';
import DownloadBrief from './components/DownloadBrief.jsx';
import { buildExport } from './engine/exportBrief.js';
import { analyse } from './engine/analyse.js';
import { createBrief, mergeBrief } from './engine/brief.js';
import { buildQuestions } from './engine/questions.js';
import { buildReadings } from './engine/readings.js';
import { applyReply, auditTrail, createLoop, currentRows, statusesOf, toggleChange } from './engine/replyLoop.js';
import { computeRisk } from './engine/risk.js';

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

  const rows = useMemo(() => (loop ? currentRows(loop) : []), [loop]);
  const { counts, risk } = useMemo(() => (loop ? summarise(rows) : {}), [loop, rows]);
  const trail = useMemo(() => (loop ? auditTrail(loop) : []), [loop]);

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
    setBusy(true);
    setError(null);
    setReplyError(null);
    try {
      const r = await analyse(text);
      setResult(r);
      setLoop(createLoop(r.rows));
      setBrief(createBrief(r.rows));
    } catch (e) {
      setResult(null);
      setLoop(null);
      setBrief([]);
      setError(e.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function reply(text) {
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
      setBusy(false);
    }
  }

  return (
    <>
      <a href="#results" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-slate-900">
        Skip to results
      </a>
    <main className="mx-auto max-w-3xl space-y-5 p-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">BriefReady</h1>
        <p className="mt-1 text-stone-600">Most tools fill in the blanks. BriefReady refuses to.</p>
      </header>

      <RequestInput onSubmit={run} busy={busy} />

      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
      {result?.notice && <p role="status" className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">{result.notice}</p>}

      {busy && !loop && <p role="status" className="text-sm text-stone-600">Reading the request...</p>}
      <div id="results" ref={resultsRef} tabIndex={-1} className="space-y-5 outline-none">
      {loop && (
        <section className="rounded-lg border border-stone-300 bg-white p-5" aria-live="polite">
          <p className="text-slate-900">
            <strong>{counts.unclear + counts.missing} of 7</strong> decisions are unclear or missing:{' '}
            {counts.confirmed} confirmed, {counts.unclear} unclear, {counts.missing} missing.
          </p>
          <p className="mt-1 text-slate-900">
            Risk score <strong>{risk.score} / 100, {risk.band}</strong>: {risk.advice.toLowerCase()}.
          </p>
        </section>
      )}

      {loop && <DecisionTable rows={rows} droppedCount={result?.droppedCount ?? 0} />}
      {loop && <Readings readings={buildReadings(rows)} />}
      {loop && <QuestionList questions={buildQuestions(rows)} />}
      {loop && <ReplyLoop error={replyError} trail={trail} busy={busy} onReply={reply} onToggle={(id) => changeLoop(toggleChange(loop, id))} />}
      {loop && <BriefEditor brief={brief} onChange={setBrief} />}
      {loop && (
        <DownloadBrief
          data={buildExport({
            request: result?.text ?? '',
            rows,
            risk,
            brief,
            questions: buildQuestions(rows),
            trail,
            generatedAt: new Date().toISOString().slice(0, 10),
          })}
        />
      )}
      </div>
    </main>
    </>
  );
}
