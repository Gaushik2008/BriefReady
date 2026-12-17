import { useState, useMemo } from 'react';
import AnnotatedRequest from './components/AnnotatedRequest.jsx';
import DecisionTable from './components/DecisionTable.jsx';
import SummaryStrip from './components/SummaryStrip.jsx';
import RiskMeter from './components/RiskMeter.jsx';
import ClientBrief from './components/ClientBrief.jsx';
import ReplyLoop from './components/ReplyLoop.jsx';
import QuestionList from './components/QuestionList.jsx';
import Readings from './components/Readings.jsx';
import ProjectChecklist from './components/ProjectChecklist.jsx';
import RiskFactors from './components/RiskFactors.jsx';
import ScopePanel from './components/ScopePanel.jsx';
import BriefEditor from './components/BriefEditor.jsx';
import ReadinessPanel from './components/ReadinessPanel.jsx';
import DownloadBrief from './components/DownloadBrief.jsx';
import WorstCaseToggle from './components/WorstCaseToggle.jsx';
import { getFixture, getRequest, getLoop, getResult } from './components/WorstCaseFixtures.jsx';
import { buildExport } from './engine/exportBrief.js';
import { buildReadings } from './engine/readings.js';

// Demo-only: a standalone page that renders all components with the worst-case toggle
export default function DemoApp() {
  const [mode] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('data') || 'demo';
    }
    return 'demo';
  });

  const fixture = useMemo(() => getFixture(mode), [mode]);
  const requestText = useMemo(() => getRequest(mode), [mode]);
  const loop = useMemo(() => getLoop(mode), [mode]);
  const result = useMemo(() => getResult(mode), [mode]);

  if (!fixture) {
    return (
      <main className="mx-auto max-w-5xl px-5 pb-16 pt-8">
        <h1 className="font-serif text-4xl font-bold text-ink">Demo: No data for this mode</h1>
        <p className="mt-4 text-slate-600">Select a different mode from the toggle.</p>
      </main>
    );
  }

  const {
    rows,
    type,
    topics,
    conflicts,
    questions,
    factors,
    boundaries,
    criteria,
    readiness,
    clientDoc,
    trail,
    brief,
    counts,
    risk,
  } = fixture;

  function handleReply(text) {
    // In demo, we just show the reply was received
    alert('Reply received (demo mode): ' + text);
  }

  function handleToggle(id) {
    if (!loop) return;
    // Demo: just log
    console.log('Toggle change:', id);
  }

  function handleResolve(id, choice) {
    if (!loop) return;
    console.log('Resolve conflict:', id, choice);
  }

  return (
    <WorstCaseToggle>
      {(currentMode) => (
        <main className="mx-auto max-w-5xl px-5 pb-16 pt-8">
          <header className="no-print mb-8">
            <h1 className="font-serif font-bold tracking-tight text-ink text-4xl">BriefReady — Component Stress Test</h1>
            <p className="mt-2 text-slate-600">
              Mode: <strong className="text-ink">{currentMode}</strong> — flip the toggle at bottom to test worst-case data.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Request preview: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">{requestText.slice(0, 120)}...</code>
            </p>
          </header>

          <SummaryStrip risk={risk} counts={counts} readiness={readiness} />

          {conflicts.length > 0 && (
            <section role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-900 mb-8" aria-labelledby="conflict-title">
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

          <div className="space-y-8">
            <section aria-labelledby="evidence-title">
              <h2 id="evidence-title" className="font-serif text-xl font-bold text-ink">Annotated Request</h2>
              <AnnotatedRequest text={result?.text ?? ''} rows={rows} showBlanks={false} />
            </section>

            <section aria-labelledby="decisions-title">
              <h2 id="decisions-title" className="font-serif text-xl font-bold text-ink">Decision Table</h2>
              <DecisionTable rows={rows} droppedCount={result?.droppedCount ?? 0} />
            </section>

            <section aria-labelledby="questions-title">
              <h2 id="questions-title" className="font-serif text-xl font-bold text-ink">Questions</h2>
              <QuestionList questions={questions} />
            </section>

            <section aria-labelledby="reply-title">
              <h2 id="reply-title" className="font-serif text-xl font-bold text-ink">Reply Loop</h2>
              <ReplyLoop
                error={null}
                notice={null}
                trail={trail}
                busy={false}
                onReply={handleReply}
                onToggle={handleToggle}
                onResolve={handleResolve}
              />
            </section>

            <section aria-labelledby="brief-title">
              <h2 id="brief-title" className="font-serif text-xl font-bold text-ink">Client Brief</h2>
              {clientDoc && <ClientBrief doc={clientDoc} onMarkdown={() => {}} />}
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
            </section>

            <section aria-labelledby="scope-title">
              <h2 id="scope-title" className="font-serif text-xl font-bold text-ink">Scope Panel</h2>
              {boundaries && <ScopePanel boundaries={boundaries} criteria={criteria} />}
              <BriefEditor brief={brief} onChange={() => {}} />
            </section>

            <section aria-labelledby="details-title">
              <h2 id="details-title" className="font-serif text-xl font-bold text-ink">Details</h2>
              <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
                <RiskMeter counts={counts} risk={risk} />
                <ReadinessPanel readiness={readiness} />
              </div>
              <RiskFactors factors={factors} />
              <Readings readings={buildReadings(rows)} />
              <ProjectChecklist type={type} topics={topics} />
            </section>
          </div>
        </main>
      )}
    </WorstCaseToggle>
  );
}