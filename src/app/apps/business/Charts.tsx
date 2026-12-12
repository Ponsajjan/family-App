'use client'

import { useMemo, useRef, useState } from "react";
import { compactRs, formatNum, formatRs, type BusinessResult } from "@/utils/businessUtils";

// Status colors (reserved for profit / loss). Always paired with a sign and a text value.
const GOOD = '#16a34a';
const BAD = '#dc2626';

function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) ?? step0;
  const ticks: number[] = [];
  const end = Math.ceil(max / step) * step;
  for (let v = Math.floor(min / step) * step; v <= end + step * 0.001; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

/** Chart 1: monthly profit vs monthly sales (0 → 2× expected), break-even marked. */
export function ProfitVsSalesChart({ r }: { r: BusinessResult }) {
  const W = 640, H = 300, M = { t: 16, r: 16, b: 40, l: 64 };
  const iw = W - M.l - M.r, ih = H - M.t - M.b;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const maxSales = Math.max(r.sales * 2, Number.isFinite(r.breakEvenUnits) ? r.breakEvenUnits * 1.2 : 0, 10);
  const points = useMemo(() => {
    const n = 60;
    return Array.from({ length: n + 1 }, (_, i) => {
      const s = (maxSales * i) / n;
      return { s, p: s * r.contributionMargin - r.totalMonthlyCost };
    });
  }, [maxSales, r.contributionMargin, r.totalMonthlyCost]);

  const yMin = Math.min(0, ...points.map(p => p.p));
  const yMax = Math.max(0, ...points.map(p => p.p));
  const yTicks = niceTicks(yMin, yMax);
  const y0 = yTicks[0], y1 = yTicks[yTicks.length - 1];
  const xTicks = niceTicks(0, maxSales).filter(t => t <= maxSales);
  const x = (s: number) => M.l + (s / maxSales) * iw;
  const y = (p: number) => M.t + ih - ((p - y0) / (y1 - y0)) * ih;

  const path = points.map((pt, i) => `${i ? 'L' : 'M'}${x(pt.s).toFixed(1)},${y(pt.p).toFixed(1)}`).join(' ');
  const be = Number.isFinite(r.breakEvenUnits) && r.breakEvenUnits <= maxSales ? r.breakEvenUnits : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const s = Math.min(maxSales, Math.max(0, ((px - M.l) / iw) * maxSales));
    setHover(s);
  };

  const hoverProfit = hover !== null ? hover * r.contributionMargin - r.totalMonthlyCost : 0;
  const tipLeft = hover !== null && x(hover) > W * 0.6;

  return (
    <figure className="w-full">
      <figcaption className="text-sm font-semibold mb-1">Monthly profit vs. monthly sales</figcaption>
      <p className="text-xs opacity-70 mb-2">Profit before tax. Break-even is where the line crosses zero.</p>
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto text-text_color touch-none"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={`Line chart of monthly profit from 0 to ${formatNum(maxSales)} units. Break-even at ${be !== null ? formatNum(be) : 'not reached'} units.`}
        >
          {/* Grid + y axis */}
          {yTicks.map(t => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.6 : 0.12} strokeWidth={t === 0 ? 1.5 : 1} />
              <text x={M.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="currentColor" opacity={0.7}>{compactRs(t)}</text>
            </g>
          ))}
          {xTicks.map(t => (
            <text key={t} x={x(t)} y={H - M.b + 18} textAnchor="middle" fontSize="11" fill="currentColor" opacity={0.7}>{formatNum(t)}</text>
          ))}
          <text x={M.l + iw / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="currentColor" opacity={0.7}>Units sold per month</text>

          {/* Loss / profit zones */}
          {be !== null && (
            <>
              <rect x={M.l} y={M.t} width={x(be) - M.l} height={ih} fill={BAD} opacity={0.05} />
              <rect x={x(be)} y={M.t} width={W - M.r - x(be)} height={ih} fill={GOOD} opacity={0.05} />
            </>
          )}

          {/* Expected sales marker */}
          <line x1={x(r.sales)} x2={x(r.sales)} y1={M.t} y2={M.t + ih} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 4" />
          <text x={x(r.sales) + 4} y={M.t + 12} fontSize="11" fill="currentColor" opacity={0.8}>Expected</text>

          <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />

          {be !== null && (
            <g>
              <circle cx={x(be)} cy={y(0)} r={5} fill="currentColor" stroke="rgba(var(--main_background))" strokeWidth={2} />
              <text x={x(be) + 8} y={y(0) + 18} textAnchor="start" fontSize="11" fontWeight={600} fill="currentColor">
                Break-even: {formatNum(Math.ceil(be))} units
              </text>
            </g>
          )}

          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={M.t + ih} stroke="currentColor" strokeOpacity={0.5} />
              <circle cx={x(hover)} cy={y(hoverProfit)} r={4} fill="currentColor" stroke="rgba(var(--main_background))" strokeWidth={2} />
            </g>
          )}
        </svg>
        {hover !== null && (
          <div
            className="absolute top-2 pointer-events-none bg-field_color border border-border_color rounded-md px-2 py-1 text-xs shadow-sm whitespace-nowrap"
            style={tipLeft ? { right: `${((W - x(hover)) / W) * 100 + 2}%` } : { left: `${(x(hover) / W) * 100 + 2}%` }}
          >
            <div>{formatNum(Math.round(hover))} units/month</div>
            <div className="font-semibold">{hoverProfit >= 0 ? 'Profit' : 'Loss'}: {formatRs(hoverProfit)}</div>
          </div>
        )}
      </div>
    </figure>
  );
}

/** Chart 2: sensitivity scenarios as horizontal bars from a zero baseline. */
export function SensitivityChart({ r }: { r: BusinessResult }) {
  const rows = r.sensitivity;
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, rowH = 34, M = { t: 8, r: 90, b: 24, l: 230 };
  const H = M.t + M.b + rows.length * rowH;
  const iw = W - M.l - M.r;
  const ticks = niceTicks(Math.min(0, ...rows.map(d => d.profit)), Math.max(0, ...rows.map(d => d.profit)), 4);
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const x = (v: number) => M.l + ((v - lo) / (hi - lo)) * iw;

  return (
    <figure className="w-full">
      <figcaption className="text-sm font-semibold mb-1">Sensitivity: monthly profit by scenario</figcaption>
      <p className="text-xs opacity-70 mb-2">Profit before tax. Bars left of zero are losses.</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto text-text_color" role="img" aria-label="Bar chart of monthly profit for each sensitivity scenario">
        {ticks.map(t => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={M.t} y2={H - M.b} stroke="currentColor" strokeOpacity={t === 0 ? 0.6 : 0.12} strokeWidth={t === 0 ? 1.5 : 1} />
            <text x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="currentColor" opacity={0.7}>{compactRs(t)}</text>
          </g>
        ))}
        {rows.map((d, i) => {
          const yTop = M.t + i * rowH + 7;
          const bh = rowH - 14;
          const x0 = x(0), x1 = x(d.profit);
          const left = Math.min(x0, x1), w = Math.max(Math.abs(x1 - x0), 1);
          const positive = d.profit >= 0;
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              {/* Full-row hit target */}
              <rect x={0} y={M.t + i * rowH} width={W} height={rowH} fill={hover === i ? 'currentColor' : 'transparent'} opacity={hover === i ? 0.06 : 1} />
              <text x={M.l - 10} y={yTop + bh / 2} dy="0.32em" textAnchor="end" fontSize="12" fill="currentColor" fontWeight={i === 0 ? 600 : 400}>{d.label}</text>
              <rect x={left} y={yTop} width={w} height={bh} rx={4} fill={positive ? GOOD : BAD} opacity={hover === null || hover === i ? 0.9 : 0.5} />
              {/* Value label sits right of the bar end (profit) or right of zero (loss), never over the row label */}
              <text x={(positive ? x1 : x0) + 6} y={yTop + bh / 2} dy="0.32em" fontSize="11" fill="currentColor">
                {formatRs(d.profit)}
              </text>
              <title>{`${d.label}: ${formatRs(d.profit)} per month`}</title>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
