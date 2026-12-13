import { useEffect, useState } from "react";

export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
export const card = "border border-border_color rounded-lg bg-field_color p-4";

export type Tab = 'budget' | 'grow' | 'debt' | 'learn';

/** A request to open one guide entry; a fresh object each time so repeats still scroll. */
export type Focus = { id: string };

/** How views link to each other (e.g. a guide entry to its tool). */
export type Go = { tab: (t: Tab) => void; guide: (id: string) => void };

const PREFIX = 'money-lab-v1:';

/**
 * State saved on this device under its own key. Loaded after the first render so the
 * server and client render the same thing; `ok` rejects anything malformed.
 */
export function useStored<T>(key: string, initial: T, ok: (v: unknown) => boolean): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initial);
  // State, not a ref: nothing is written until the saved value has been applied,
  // so the default can never overwrite it (even when effects run twice in development).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
      if (raw !== null && ok(raw)) setValue(raw as T);
    } catch { /* ignore bad data */ }
    setReady(true);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (ready) localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }, [key, value, ready]);
  return [value, setValue];
}

export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export const isObjOf = (v: unknown, keys: string[]) =>
  !!v && typeof v === 'object' && keys.every(k => isNum((v as Record<string, unknown>)[k]));

/** Number input with a prefix (₹) or suffix (%, years). Empty means 0. */
export function NumberField({ label, value, onChange, prefix, suffix, min = 0, max, step = 1, hint, compact, marker }: {
  label: string;
  /** Category colour shown before the label, at full strength. */
  marker?: string; value: number; onChange: (n: number) => void;
  prefix?: string; suffix?: string; min?: number; max?: number; step?: number; hint?: string; compact?: boolean;
}) {
  return (
    <label className={`flex flex-col gap-1 ${compact ? '' : 'text-sm'}`}>
      <span className="flex items-center gap-1.5">
        {marker && <span aria-hidden="true" className="w-2.5 h-2.5 rounded-[2px] shrink-0" style={{ background: marker }} />}
        <span className={compact ? 'text-xs opacity-70' : ''}>{label}</span>
      </span>
      <span className="flex items-center rounded-md border border-border_color bg-field_color focus-within:border-border_active">
        {prefix && <span className="pl-2 text-sm opacity-60" aria-hidden="true">{prefix}</span>}
        <input type="number" inputMode="decimal" min={min} max={max} step={step}
          value={Number.isFinite(value) ? value : ''}
          onChange={e => {
            const n = e.target.value === '' ? 0 : Number(e.target.value);
            if (Number.isFinite(n)) onChange(Math.max(min, max !== undefined ? Math.min(max, n) : n));
          }}
          className="w-full min-w-0 p-2 text-sm bg-transparent outline-none tabular-nums" />
        {suffix && <span className="pr-2 text-sm opacity-60 whitespace-nowrap" aria-hidden="true">{suffix}</span>}
      </span>
      {hint && <span className="text-xs opacity-60">{hint}</span>}
    </label>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={`${card} !p-3 flex flex-col gap-0.5`}>
      <span className="text-xs uppercase tracking-wide opacity-60">{label}</span>
      <span className="text-xl font-semibold tabular-nums">{value}</span>
      {sub && <span className="text-xs opacity-60 leading-tight">{sub}</span>}
    </div>
  );
}

/** Title, one-line intro and an optional "how it works" link for a tool card. */
export function CardHead({ title, intro, onGuide }: { title: string; intro?: React.ReactNode; onGuide?: () => void }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-semibold">{title}</h2>
      {intro && (
        <p className="text-xs opacity-70 leading-relaxed">
          {intro}
          {onGuide && <> <button type="button" className="underline" onClick={onGuide}>How it works</button></>}
        </p>
      )}
    </div>
  );
}

/** Coloured box, or an outlined (unshaded) one for "nothing here". */
export function Box({ color, title, className = '' }: { color: string | null; title?: string; className?: string }) {
  return color
    ? <span title={title} className={`block aspect-square rounded-[2px] ${className}`} style={{ backgroundColor: color }} />
    : <span title={title} className={`block aspect-square rounded-[2px] border border-border_color ${className}`} />;
}

export function BoxGrid({ boxes, columns = 10, label, titleOf }: {
  boxes: (string | null)[]; columns?: number; label: string; titleOf: (color: string | null) => string;
}) {
  return (
    <div role="img" aria-label={label} className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {boxes.map((c, i) => <Box key={i} color={c} title={titleOf(c)} />)}
    </div>
  );
}

/** Named legend with values: identity never rests on colour alone. */
export function Legend({ items }: { items: { color: string | null; name: string; value: string }[] }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
      {items.map(it => (
        <li key={it.name} className="flex items-center gap-2">
          <Box color={it.color} className="w-3 h-3 shrink-0" />
          <span className="flex-1">{it.name}</span>
          <span className="tabular-nums opacity-80">{it.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Disclaimer() {
  return (
    <p className="text-xs text-center opacity-60 leading-relaxed">
      For learning only, not financial advice. Returns and rates are assumptions, not promises, and tax rules change.
      Your numbers are saved only on this device.
    </p>
  );
}
