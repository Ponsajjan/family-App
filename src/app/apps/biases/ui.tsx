// Shared styles and small building blocks for the Bias Lab pages.

export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
export const btnPrimary = "px-3 py-1.5 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40";
export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
export const card = "border border-border_color rounded-lg bg-field_color p-4";
export const chip = "px-2.5 py-1 text-xs border border-border_color rounded-full bg-main_background md:hover:bg-field_hover";

/** A labelled answer button used by the experiments: shows selected / right / wrong states after reveal. */
export function Choice({ children, onClick, selected, state, disabled }: {
  children: React.ReactNode; onClick?: () => void; selected?: boolean;
  state?: 'right' | 'wrong' | null; disabled?: boolean;
}) {
  const ring = state === 'right' ? 'border-green-600 bg-green-600/10'
    : state === 'wrong' ? 'border-red-600 bg-red-600/10'
      : selected ? 'border-border_active bg-field_hover' : 'border-border_color bg-main_background md:hover:bg-field_hover';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`w-full text-left p-3 rounded-md border text-sm leading-snug transition-colors disabled:cursor-default ${ring}`}
    >
      {children}
    </button>
  );
}

/** One-series horizontal bars with direct labels, for "what people chose in the study". */
export function ResultBars({ rows, caption }: { rows: { label: string; value: number; mine?: boolean }[]; caption?: string }) {
  return (
    <figure className="flex flex-col gap-2">
      {rows.map(r => (
        <div key={r.label} className="flex flex-col gap-0.5" title={`${r.label}: ${r.value}%`}>
          <div className="flex justify-between gap-2 text-xs">
            <span className={r.mine ? 'font-semibold' : ''}>{r.label}{r.mine && ' (your choice)'}</span>
            <span className="font-semibold tabular-nums">{r.value}%</span>
          </div>
          <div className="h-2 rounded-full bg-field_hover overflow-hidden">
            <div className="h-full rounded-full bg-accent_color" style={{ width: `${Math.max(r.value, 1)}%` }} />
          </div>
        </div>
      ))}
      {caption && <figcaption className="text-xs opacity-60">{caption}</figcaption>}
    </figure>
  );
}

/** The explanation box shown after an experiment's answer is revealed. */
export function Reveal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 p-3 rounded-md border border-border_color bg-main_background text-sm leading-relaxed" role="status">
      <p className="font-semibold">{title}</p>
      {children}
    </div>
  );
}
