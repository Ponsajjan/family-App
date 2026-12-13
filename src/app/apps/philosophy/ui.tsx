import { QUADRANTS, emotionById, schoolById, type Quadrant } from "@/utils/philosophyData";

export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
export const btnPrimary = "px-3 py-1.5 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40";
export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
export const card = "border border-border_color rounded-lg bg-field_color p-4";
export const chip = "px-2.5 py-1 text-xs rounded-full border";

export type Section = 'feel' | 'practices' | 'schools' | 'write';

/** A request to open one item; a fresh object each time so repeat requests still scroll. */
export type Focus = { id: string };

/** How other views ask to open a practice, a school or a journaling method. */
export type Nav = { practice: (id: string) => void; school: (id: string) => void; method: (id: string) => void };

export const quadrantOf = (id: Quadrant) => QUADRANTS.find(q => q.id === id)!;

/** Small marker for Indian traditions. */
export function IndiaBadge() {
  return <span className="px-1.5 py-px text-[0.65rem] font-medium rounded-full border border-border_active whitespace-nowrap">India</span>;
}

/** School name as a link to its library entry, with the India marker. */
export function SchoolLink({ id, nav, className = '' }: { id: string; nav: Nav; className?: string }) {
  const s = schoolById(id);
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <button type="button" onClick={() => nav.school(id)} className="font-semibold text-left md:hover:underline">{s.name}</button>
      {s.region === 'india' && <IndiaBadge />}
    </span>
  );
}

/** Coloured dot for a feeling's mood-meter quadrant, always next to its name. */
export function EmotionDot({ emotion, size = 'w-2.5 h-2.5' }: { emotion: string; size?: string }) {
  const e = emotionById(emotion);
  if (!e) return null;
  return <span aria-hidden="true" className={`inline-block ${size} rounded-full shrink-0`} style={{ background: quadrantOf(e.quadrant).color }} />;
}

/** 0–10 slider with its value shown. */
export function Intensity({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{value}<span className="opacity-50 font-normal">/10</span></span>
      </span>
      <input type="range" min={0} max={10} step={1} value={value} onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-current" />
      <span className="flex justify-between text-[0.7rem] opacity-50"><span>Barely</span><span>Overwhelming</span></span>
    </label>
  );
}
