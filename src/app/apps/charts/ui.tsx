/** Shared drawing helpers and page pieces for the Mind Charts app. */

export const TEXT = 'rgba(var(--text_color))';
export const LINE = 'rgba(var(--border_color))';
export const BG = 'rgba(var(--main_background))';

/** The validated categorical palette, in its fixed order (shared with Time Budget and Money Lab). */
export const PAL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const;

export const card = "border border-border_color rounded-lg bg-field_color p-4";
export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover";

// ───────────── Geometry (math angles in degrees: 0 = right, 90 = up) ─────────────

export const polar = (cx: number, cy: number, r: number, deg: number): [number, number] =>
  [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];

/** Ring segment between radii r0 and r1, from angle a0 to a1 (anticlockwise). r0 = 0 gives a pie slice. */
export function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [ox0, oy0] = polar(cx, cy, r1, a0), [ox1, oy1] = polar(cx, cy, r1, a1);
  if (r0 <= 0) return `M${cx},${cy}L${ox0},${oy0}A${r1},${r1} 0 ${large} 0 ${ox1},${oy1}Z`;
  const [ix1, iy1] = polar(cx, cy, r0, a1), [ix0, iy0] = polar(cx, cy, r0, a0);
  return `M${ox0},${oy0}A${r1},${r1} 0 ${large} 0 ${ox1},${oy1}L${ix1},${iy1}A${r0},${r0} 0 ${large} 1 ${ix0},${iy0}Z`;
}

/** Props that make an SVG shape behave like a button (click, Enter/Space, focus). */
export const pressable = (label: string, onPress: () => void, pressed?: boolean) => ({
  role: 'button' as const,
  tabIndex: 0,
  'aria-label': label,
  'aria-pressed': pressed,
  onClick: onPress,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPress(); } },
  style: { cursor: 'pointer', outline: 'none' },
});

// ───────────── Page pieces ─────────────

/** Responsive SVG that scales to its container. */
export function Svg({ viewBox, label, children, max = '26rem', onClick }: {
  viewBox: string; label: string; children: React.ReactNode; max?: string;
  onClick?: (e: React.MouseEvent<SVGSVGElement>) => void;
}) {
  return (
    <svg viewBox={viewBox} width="100%" role="img" aria-label={label} className="block mx-auto select-none" style={{ maxWidth: max }}
      fontFamily="inherit" onClick={onClick}>
      {children}
    </svg>
  );
}

/** Centred SVG text in the theme's text colour. */
export function T({ x, y, children, size = 11, weight = 400, anchor = 'middle', opacity = 1, rotate }: {
  x: number; y: number; children: React.ReactNode; size?: number; weight?: number;
  anchor?: 'start' | 'middle' | 'end'; opacity?: number; rotate?: number;
}) {
  return (
    <text x={x} y={y} fill={TEXT} fontSize={size} fontWeight={weight} textAnchor={anchor} dominantBaseline="central" opacity={opacity}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} pointerEvents="none">
      {children}
    </text>
  );
}

/** 0–100 slider with words for each end. */
export function Range({ label, value, onChange, low, high }: {
  label: string; value: number; onChange: (n: number) => void; low: string; high: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input type="range" min={0} max={100} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-current" />
      <span className="flex justify-between text-xs opacity-60"><span>{low}</span><span>{high}</span></span>
    </label>
  );
}

/** Row of pill buttons for picking one option. */
export function Pick<T extends string>({ options, value, onChange, label }: {
  options: { id: T; label: string }[]; value: T | null; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id}
          className={`px-2.5 py-1 text-xs rounded-full border ${value === o.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The highlighted "what this means for you" box. */
export function Reading({ title, children, color }: { title: string; children: React.ReactNode; color?: string }) {
  return (
    <div className="p-3 rounded-md border-2 border-border_active bg-main_background flex flex-col gap-1 text-sm" aria-live="polite">
      <p className="font-semibold flex items-center gap-2">
        {color && <span aria-hidden="true" className="w-3 h-3 rounded-[2px] shrink-0" style={{ background: color }} />}
        {title}
      </p>
      <div className="leading-relaxed opacity-90 flex flex-col gap-1">{children}</div>
    </div>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs opacity-60 text-center">{children}</p>;
}

/** What it is, how to use it, where it comes from, and how much to trust it. */
export function About({ how, source, caveat }: { how: string[]; source: string; caveat?: string }) {
  return (
    <section className={`${card} flex flex-col gap-3 text-sm`}>
      <div>
        <h3 className="font-semibold mb-1">How to use it</h3>
        <ul className="list-disc pl-5 flex flex-col gap-1 opacity-90">
          {how.map(h => <li key={h}>{h}</li>)}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold mb-1">Where it comes from</h3>
        <p className="opacity-90">{source}</p>
      </div>
      {caveat && (
        <div className="p-2.5 rounded-md border border-border_color bg-main_background">
          <p className="text-xs"><span className="font-semibold">How much to trust it: </span>{caveat}</p>
        </div>
      )}
    </section>
  );
}

/** The main card holding a chart, its controls and the reading. */
export function Stage({ children }: { children: React.ReactNode }) {
  return <section className={`${card} flex flex-col gap-4`}>{children}</section>;
}
