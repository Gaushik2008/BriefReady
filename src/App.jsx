import { useState } from 'react';
import RequestInput from './components/RequestInput.jsx';
import DecisionTable from './components/DecisionTable.jsx';
import BriefEditor from './components/BriefEditor.jsx';
import QuestionList from './components/QuestionList.jsx';
import Readings from './components/Readings.jsx';
import { buildReadings } from './engine/readings.js';
import { createBrief } from './engine/brief.js';
import { buildQuestions } from './engine/questions.js';
import { analyse } from './engine/analyse.js';

export default function App() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [brief, setBrief] = useState([]);

  async function run(text) {
    setBusy(true);
    setError(null);
    try {
      const r = await analyse(text);
      setResult(r);
      setBrief(createBrief(r.rows));
    } catch (e) {
      setResult(null);
      setBrief([]);
      setError(e.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">BriefReady</h1>
        <p className="mt-1 text-stone-600">Most tools fill in the blanks. BriefReady refuses to.</p>
      </header>

      <RequestInput onSubmit={run} busy={busy} />

      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
      {result?.notice && <p role="status" className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">{result.notice}</p>}

      {result && (
        <section className="rounded-lg border border-stone-300 bg-white p-5" aria-live="polite">
          <p className="text-slate-900">
            <strong>{result.counts.unclear + result.counts.missing} of 7</strong> decisions are unclear or missing:{' '}
            {result.counts.confirmed} confirmed, {result.counts.unclear} unclear, {result.counts.missing} missing.
          </p>
          <p className="mt-1 text-slate-900">
            Risk score <strong>{result.risk.score} / 100, {result.risk.band}</strong>: {result.risk.advice.toLowerCase()}.
          </p>
        </section>
      )}

      {result && <DecisionTable rows={result.rows} droppedCount={result.droppedCount} />}
      {result && <Readings readings={buildReadings(result.rows)} />}
      {result && <QuestionList questions={buildQuestions(result.rows)} />}
      {result && <BriefEditor brief={brief} onChange={setBrief} />}
    </main>
  );
}
