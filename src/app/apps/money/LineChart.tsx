import { useEffect, useRef, useState } from "react";

export type Series = { name: string; color: string; values: number[]; area?: boolean };

/** Clean axis steps: 1, 2 or 5 times a power of ten, with at most 5 gridlines above zero. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw)!;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

const M = { top: 12, right: 14, bottom: 26, left: 56 };

/**
 * Line chart with a light area wash, one y-axis, a crosshair tooltip on hover or touch,
 * a legend for two or more series, and a table view.
 */
export default function LineChart({ series, xLabel, xTick, yFormat, label, height = 230, tableEvery = 1 }: {
  series: Series[];
  /** Label for point i, used in the tooltip and table (e.g. "Year 5"). */
  xLabel: (i: number) => string;
  /** Short axis label for point i, or null to skip a tick. */
  xTick: (i: number, n: number) => string | null;
  yFormat: (v: number) => string;
  label: string;
  height?: number;
  /** Show every nth row in the table view. */
  tableEvery?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = Math.max(...series.map(s => s.values.length), 1);
  const ticks = niceTicks(Math.max(...series.flatMap(s => s.values), 0));
  const yMax = ticks[ticks.length - 1];
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const x = (i: number) => M.left + (n === 1 ? 0 : (i / (n - 1)) * w);
  const y = (v: number) => M.top + h - (Math.max(0, v) / yMax) * h;

  const line = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = (vs: number[]) => `${line(vs)}L${x(vs.length - 1).toFixed(1)},${y(0)}L${x(0)},${y(0)}Z`;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left - M.left;
    setHover(Math.max(0, Math.min(n - 1, Math.round((px / w) * (n - 1)))));
  };

  const tipLeft = hover === null ? 0 : Math.min(Math.max(x(hover) + 10, 0), width - 180);

  return (
    <div className="flex flex-col gap-2">
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Legend">
          {series.map(s => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block w-3 h-[3px] rounded-full" style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div ref={wrap} className="relative w-full select-none">
        <svg width={width} height={height} role="img" aria-label={label} className="block touch-pan-y"
          onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.left} x2={M.left + w} y1={y(t)} y2={y(t)} stroke="rgba(var(--border_color), 0.35)" strokeWidth={1} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="rgba(var(--text_color))" opacity={0.6}>{yFormat(t)}</text>
            </g>
          ))}
          {Array.from({ length: n }, (_, i) => {
            const t = xTick(i, n);
            // Skip a tick that would collide with the last one.
            if (t !== null && i !== n - 1 && x(n - 1) - x(i) < 36) return null;
            return t === null ? null : (
              <text key={i} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize={11}
                fill="rgba(var(--text_color))" opacity={0.6}>{t}</text>
            );
          })}
          {series.filter(s => s.area).map(s => <path key={`a-${s.name}`} d={area(s.values)} fill={s.color} opacity={0.1} />)}
          {series.map(s => (
            <path key={`l-${s.name}`} d={line(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={M.top} y2={M.top + h} stroke="rgba(var(--text_color))" strokeOpacity={0.4} strokeWidth={1} />
              {series.map(s => s.values[hover] !== undefined && (
                <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r={4.5} fill={s.color} stroke="rgba(var(--main_background))" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-1 z-10 min-w-[10rem] p-2 rounded-md border border-border_color bg-main_background shadow-sm text-xs"
            style={{ left: tipLeft }}>
            <p className="font-semibold mb-1">{xLabel(hover)}</p>
            {series.map(s => s.values[hover] !== undefined && (
              <p key={s.name} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{ background: s.color }} />
                <span className="flex-1">{s.name}</span>
                <span className="tabular-nums font-medium">{yFormat(s.values[hover])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="text-xs">
        <summary className="cursor-pointer opacity-70">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-left opacity-70">
                <th className="py-1 pr-2 font-medium" scope="col"> </th>
                {series.map(s => <th key={s.name} className="py-1 pr-2 font-medium text-right" scope="col">{s.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: n }, (_, i) => i).filter(i => i % tableEvery === 0 || i === n - 1).map(i => (
                <tr key={i} className="border-t border-border_color">
                  <th className="py-1 pr-2 text-left font-normal" scope="row">{xLabel(i)}</th>
                  {series.map(s => <td key={s.name} className="py-1 pr-2 text-right">{s.values[i] !== undefined ? yFormat(s.values[i]) : '–'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
