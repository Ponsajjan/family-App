import { CATEGORIES, formatHours, type CategoryId } from "@/utils/timeUtils";

export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
export const card = "border border-border_color rounded-lg bg-field_color p-4";

const colorOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!.color;
const nameOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!.name;

/** − value + control that moves in 15-minute steps. */
export function HourStepper({ value, onChange, label, max = 24 }: {
  value: number; onChange: (v: number) => void; label: string; max?: number;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(0, Math.round(v * 4) / 4)));
  const step = "w-8 h-8 rounded-md border border-border_color bg-main_background md:hover:bg-field_hover disabled:opacity-30 text-lg leading-none";
  return (
    <span className="flex items-center gap-1 shrink-0" role="group" aria-label={label}>
      <button type="button" className={step} onClick={() => set(value - 0.25)} disabled={value <= 0} aria-label={`${label}: 15 minutes less`}>−</button>
      <span className="w-16 text-center text-sm tabular-nums" aria-live="polite">{formatHours(value)}</span>
      <button type="button" className={step} onClick={() => set(value + 0.25)} disabled={value >= max} aria-label={`${label}: 15 minutes more`}>+</button>
    </span>
  );
}

/** Coloured box for a category, outlined (unshaded) box for free time. */
export function Box({ id, title, className = '' }: { id: CategoryId | null; title?: string; className?: string }) {
  return id
    ? <span title={title} className={`block aspect-square rounded-[2px] ${className}`} style={{ backgroundColor: colorOf(id) }} />
    : <span title={title} className={`block aspect-square rounded-[2px] border border-border_color ${className}`} />;
}

/** A grid of boxes. `minutesPerBox` is only used for the hover text. */
export function BoxGrid({ boxes, columns, minutesPerBox, label, gap = 'gap-[2px]' }: {
  boxes: (CategoryId | null)[]; columns: number; minutesPerBox: number; label: string; gap?: string;
}) {
  const unit = minutesPerBox >= 60 ? `${minutesPerBox / 60} h` : `${minutesPerBox} min`;
  return (
    <div role="img" aria-label={label} className={`grid ${gap}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {boxes.map((id, i) => <Box key={i} id={id} title={`${id ? nameOf(id) : 'Free time'} · ${unit}`} />)}
    </div>
  );
}

/** Named legend with values: identity is never carried by colour alone. */
export function Legend({ items }: { items: { id: CategoryId | null; value: string }[] }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
      {items.map(it => (
        <li key={it.id ?? 'free'} className="flex items-center gap-2">
          <Box id={it.id} className="w-3 h-3 shrink-0" />
          <span className="flex-1">{it.id ? nameOf(it.id) : 'Free time'}</span>
          <span className="tabular-nums opacity-80">{it.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={`${card} flex flex-col gap-0.5`}>
      <span className="text-xs uppercase tracking-wide opacity-60">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {sub && <span className="text-xs opacity-60">{sub}</span>}
    </div>
  );
}
