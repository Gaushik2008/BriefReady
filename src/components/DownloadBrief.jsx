import { useState } from 'react';
import { toMarkdown, toPlainText } from '../engine/exportBrief.js';
import { download } from '../download.js';

// Download only: nothing is uploaded or sent. The file is built in the browser.
export default function DownloadBrief({ data }) {
  const [error, setError] = useState(null);
  function save(name, mime, format) {
    setError(null);
    try {
      download(name, mime, format(data));
    } catch {
      setError('Could not start the download. Try again or use the other format.');
    }
  }
  return (
    <section className="panel" aria-labelledby="download-title">
      <h2 id="download-title" className="text-lg font-semibold text-ink">Download the brief</h2>
      <p className="mt-1 text-sm text-slate-600">Includes the confirmed lines, the open gaps, the questions and the audit trail.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => save('briefready-brief.md', 'text/markdown', toMarkdown)} className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white">
          Download Markdown
        </button>
        <button type="button" onClick={() => save('briefready-brief.txt', 'text/plain', toPlainText)} className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-ink">
          Download text
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </section>
  );
}
