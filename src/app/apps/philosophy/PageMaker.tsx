import { useEffect, useState } from "react";
import { btn } from "./ui";

/** One block on a journal page: a prompt, optional context, and blank lines to write on. */
export type PagePrompt = { text: string; note?: string; lines?: number };

export type PageSpec = { title: string; subtitle?: string; prompts: PagePrompt[] };

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function dateLabel() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function pageText(spec: PageSpec, date: string) {
  return [
    `${spec.title}`,
    date,
    spec.subtitle ?? '',
    '',
    ...spec.prompts.flatMap((p, i) => [`${i + 1}. ${p.text}`, ...(p.note ? [`   (${p.note})`] : []), '', '']),
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '' && a[i - 2] === '')).join('\n').trim() + '\n';
}

/** Prints the page on its own, with ruled lines, through a hidden frame. */
function printPage(spec: PageSpec, date: string) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(spec.title)}</title><style>
    body{font-family:Georgia,serif;margin:2cm;color:#111}
    h1{font-size:20pt;margin:0} .d{color:#555;margin:4pt 0 2pt} .s{color:#555;font-style:italic;margin-bottom:16pt}
    .p{margin-top:14pt;break-inside:avoid} .q{font-weight:bold} .n{color:#555;font-size:10pt}
    .l{border-bottom:1px solid #bbb;height:26pt}
  </style></head><body>
    <h1>${esc(spec.title)}</h1><div class="d">${esc(date)}</div>${spec.subtitle ? `<div class="s">${esc(spec.subtitle)}</div>` : ''}
    ${spec.prompts.map((p, i) => `<div class="p"><div class="q">${i + 1}. ${esc(p.text)}</div>${p.note ? `<div class="n">${esc(p.note)}</div>` : ''}${'<div class="l"></div>'.repeat(p.lines ?? 3)}</div>`).join('')}
  </body></html>`;
  const frame = document.createElement('iframe');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open(); doc.write(html); doc.close();
  const w = frame.contentWindow!;
  const cleanup = () => frame.remove();
  w.addEventListener('afterprint', cleanup);
  setTimeout(cleanup, 60000);
  w.focus(); w.print();
}

/**
 * A journal page to copy into your own notebook or notes app.
 * Nothing written here is kept: the app only prepares the page.
 */
export default function PageMaker({ spec }: { spec: PageSpec }) {
  const [date, setDate] = useState('');
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => { setDate(dateLabel()); setCanShare(typeof navigator !== 'undefined' && !!navigator.share); }, []);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t); }, [copied]);

  const text = pageText(spec, date);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* clipboard blocked: the text is still visible to copy by hand */ }
  };
  const share = () => navigator.share?.({ title: spec.title, text }).catch(() => {});

  return (
    <div className="flex flex-col gap-2">
      <article aria-label={`Journal page: ${spec.title}`}
        className="relative p-4 pl-8 rounded-md border border-border_color bg-main_background">
        <span aria-hidden="true" className="absolute left-5 top-0 bottom-0 border-l border-border_color" />
        <header className="pl-2 mb-3">
          <h4 className="font-semibold">{spec.title}</h4>
          <p className="text-xs opacity-60">{date}</p>
          {spec.subtitle && <p className="text-xs italic opacity-70 mt-1">{spec.subtitle}</p>}
        </header>
        <ol className="flex flex-col gap-3 pl-2">
          {spec.prompts.map((p, i) => (
            <li key={i} className="text-sm">
              <p><span className="opacity-60 tabular-nums">{i + 1}.</span> {p.text}</p>
              {p.note && <p className="text-xs opacity-60 mt-0.5">{p.note}</p>}
              <div aria-hidden="true" className="mt-1">
                {Array.from({ length: Math.min(p.lines ?? 2, 3) }, (_, j) => <div key={j} className="h-5 border-b border-dashed border-border_color" />)}
              </div>
            </li>
          ))}
        </ol>
      </article>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={copy}>{copied ? 'Copied ✓' : 'Copy prompts'}</button>
        {canShare && <button type="button" className={btn} onClick={share}>Share to notes…</button>}
        <button type="button" className={btn} onClick={() => printPage(spec, date)}>Print page</button>
        <span className="text-xs opacity-60">Write it in your own notebook or notes app. Nothing is saved here.</span>
      </div>
    </div>
  );
}
