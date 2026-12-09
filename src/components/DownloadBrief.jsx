import { toMarkdown, toPlainText } from '../engine/exportBrief.js';

function save(name, mime, content) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Download only: nothing is uploaded or sent. The file is built in the browser.
export default function DownloadBrief({ data }) {
  return (
    <section className="rounded-lg border border-stone-300 bg-white p-5" aria-labelledby="download-title">
      <h2 id="download-title" className="text-lg font-semibold text-slate-900">Download the brief</h2>
      <p className="mt-1 text-sm text-stone-600">Includes the confirmed lines, the open gaps, the questions and the audit trail.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => save('briefready-brief.md', 'text/markdown', toMarkdown(data))} className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white">
          Download Markdown
        </button>
        <button type="button" onClick={() => save('briefready-brief.txt', 'text/plain', toPlainText(data))} className="rounded border border-slate-900 px-3 py-1.5 text-sm font-medium text-slate-900">
          Download text
        </button>
      </div>
    </section>
  );
}
