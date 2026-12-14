/** Shared pieces for Perspective Lab. Drawing helpers come from Mind Atlas. */
export { About, BG, Hint, LINE, PAL, Pick, Range, Reading, Stage, Svg, T, TEXT, btn, card, polar, pressable, sector } from "../atlas/ui";

export type Tab = 'me' | 'levels' | 'read' | 'values' | 'tools';

export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-main_background outline-none focus:border-border_active";
export const pill = (on: boolean) =>
  `px-2.5 py-1 text-xs rounded-full border text-left ${on ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`;

export function SectionHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="text-sm opacity-75">{children}</p>}
    </div>
  );
}

/** Five-point agree scale; `value` is 0–4 or null when unanswered. */
export function AgreeScale({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number) => void }) {
  const words = ['Strongly disagree', 'Disagree', 'Not sure', 'Agree', 'Strongly agree'];
  const short = ['−−', '−', '?', '+', '++'];
  return (
    <div className="flex flex-col gap-1.5 text-sm" role="group" aria-label={label}>
      <p>{label}</p>
      <div className="grid grid-cols-5 gap-1">
        {words.map((w, i) => (
          <button key={w} type="button" aria-pressed={value === i} aria-label={w} title={w} onClick={() => onChange(i)}
            className={`py-1 text-xs rounded-md border ${value === i ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
            <span className="sm:hidden">{short[i]}</span><span className="hidden sm:inline">{w}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bar with a label and value; `max` sets the full width. */
export function Bar({ label, value, max, color, note, bold }: { label: string; value: number; max: number; color: string; note?: string; bold?: boolean }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-sm">
      <span className={`truncate ${bold ? 'font-semibold' : ''}`}>{label}</span>
      <span className="h-3 rounded-[4px] bg-main_background border border-border_color overflow-hidden">
        <span className="block h-full rounded-r-[4px]" style={{ width: `${Math.max(0, Math.min(1, value / max)) * 100}%`, background: color }} />
      </span>
      <span className="text-right tabular-nums opacity-80">{note ?? value}</span>
    </div>
  );
}
