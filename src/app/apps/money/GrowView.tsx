import { useMemo, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import DropdownSelect from "@/components/DropdownSelect";
import {
  PALETTE, doublingYears, duration, equityShare, growth, inr, inrShort, monthsToTarget, rule72, type GrowthInput,
} from "@/utils/moneyUtils";
import LineChart from "./LineChart";
import { BoxGrid, CardHead, Legend, NumberField, Stat, card, isObjOf, useStored, type Go } from "./ui";

const DEFAULT_GROWTH: GrowthInput = { lumpsum: 0, monthly: 5000, stepUp: 0, rate: 12, years: 20, inflation: 6, delay: 0 };
type Fire = { expenses: number; multiple: number; saved: number; monthly: number; realRate: number };
const DEFAULT_FIRE: Fire = { expenses: 40000, multiple: 30, saved: 500000, monthly: 15000, realRate: 5 };

export default function GrowView({ go }: { go: Go }) {
  const [g, setG] = useStored<GrowthInput>('growth', DEFAULT_GROWTH, v => isObjOf(v, ['lumpsum', 'monthly', 'stepUp', 'rate', 'years', 'inflation']));
  const [fire, setFire] = useStored<Fire>('fire', DEFAULT_FIRE, v => isObjOf(v, ['expenses', 'multiple', 'saved', 'monthly', 'realRate']));
  const [age, setAge] = useStored<number>('age', 30, v => typeof v === 'number');
  const [base, setBase] = useState('100');
  const [real, setReal] = useState<'nominal' | 'real'>('nominal');
  const [r72, setR72] = useState(8);

  const set = (patch: Partial<GrowthInput>) => setG(x => ({ ...x, ...patch }));
  const years = Math.max(1, Math.min(50, Math.round(g.years)));
  const now = useMemo(() => growth({ ...g, years, delay: 0 }), [g, years]);
  const later = useMemo(() => (g.delay ? growth({ ...g, years }) : null), [g, years]);
  const deflate = (v: number, y: number) => (real === 'real' ? v / Math.pow(1 + g.inflation / 100, y) : v);

  const end = now[now.length - 1];
  const endValue = deflate(end.value, years);
  const endInvested = deflate(end.invested, years);

  const series = [
    { name: 'Value', color: PALETTE[1], values: now.map(p => deflate(p.value, p.year)), area: true },
    { name: 'Amount invested', color: PALETTE[0], values: now.map(p => deflate(p.invested, p.year)), area: true },
    ...(later ? [{ name: `Value if you start ${g.delay} years later`, color: PALETTE[2], values: later.map(p => deflate(p.value, p.year)) }] : []),
  ];

  const fireTarget = fire.expenses * 12 * fire.multiple;
  const fireMonths = monthsToTarget(fire.saved, fire.monthly, fire.realRate, fireTarget);
  const equity = equityShare(age, Number(base));

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-4`}>
        <CardHead title="SIP and compounding calculator"
          intro="How regular investing grows. Change the numbers and hover or tap the chart."
          onGuide={() => go.guide('sip')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <NumberField compact label="Every month" prefix="₹" step={500} value={g.monthly} onChange={n => set({ monthly: n })} />
          <NumberField compact label="One-time amount" prefix="₹" step={10000} value={g.lumpsum} onChange={n => set({ lumpsum: n })} />
          <NumberField compact label="Expected return" suffix="% a year" step={0.5} max={30} value={g.rate} onChange={n => set({ rate: n })} />
          <NumberField compact label="For" suffix="years" min={1} max={50} value={g.years} onChange={n => set({ years: n })} />
          <NumberField compact label="Increase SIP yearly" suffix="%" max={50} value={g.stepUp} onChange={n => set({ stepUp: n })} />
          <NumberField compact label="Inflation" suffix="% a year" step={0.5} max={20} value={g.inflation} onChange={n => set({ inflation: n })} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SlideSwitch label="Show values" value={real} onChange={setReal}
            options={[{ id: 'nominal', label: 'Future ₹' }, { id: 'real', label: 'Today’s ₹' }]} />
          <label className="flex items-center gap-2 text-xs">
            <span className="opacity-70">Compare starting later</span>
            <DropdownSelect value={g.delay ?? 0} onChange={e => set({ delay: Number(e.target.value) })} wrapperClassName="w-40">
              {[0, 1, 3, 5, 10].map(d => <option key={d} value={d}>{d ? `${d} years later` : 'Off'}</option>)}
            </DropdownSelect>
          </label>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="You invest" value={inrShort(endInvested)} />
          <Stat label="It becomes" value={inrShort(endValue)} sub={endInvested > 0 ? `${(endValue / endInvested).toFixed(1)}× what you put in` : undefined} />
          <Stat label="Growth" value={inrShort(endValue - endInvested)} sub={real === 'real' ? 'in today’s money' : 'before inflation'} />
        </div>
        <LineChart series={series} label={`Growth over ${years} years`} yFormat={inrShort}
          xLabel={i => (i === 0 ? 'Start' : `Year ${i}`)}
          xTick={(i, n) => (i === 0 ? 'Now' : i === n - 1 || i % (n > 26 ? 10 : 5) === 0 ? `${i}y` : null)} />
        {later && (
          <p className="text-sm">
            Waiting {g.delay} years costs you <b>{inrShort(endValue - deflate(later[later.length - 1].value, years))}</b> by year {years}, even though you’d invest only {inrShort(end.invested - later[later.length - 1].invested)} less.
          </p>
        )}
        <p className="text-xs opacity-60">
          Assumes a steady yearly return compounding monthly, with money added at the start of each month. Real returns go up and down.
          Some online calculators divide the yearly rate by 12 and show slightly higher results.
        </p>
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Rule of 72" intro="Divide 72 by the yearly rate to see how long money takes to double. It works for debts and inflation too." onGuide={() => go.guide('rule-72')} />
        <div className="w-44"><NumberField compact label="Yearly rate" suffix="%" step={0.5} max={60} value={r72} onChange={setR72} /></div>
        {r72 > 0 ? (
          <>
            <p className="text-sm">
              At {r72}%, money doubles in about <b>{rule72(r72).toFixed(1)} years</b> <span className="opacity-60">(exactly {doublingYears(r72).toFixed(1)})</span>.
            </p>
            <ol className="flex flex-wrap items-center gap-2 text-sm">
              {[0, 1, 2, 3].map(k => (
                <li key={k} className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md border border-border_color bg-main_background tabular-nums">
                    {inrShort(100000 * 2 ** k)}{k > 0 && <span className="opacity-60"> · {Math.round(doublingYears(r72) * k)}y</span>}
                  </span>
                  {k < 3 && <span aria-hidden="true" className="opacity-50">→</span>}
                </li>
              ))}
            </ol>
            <p className="text-xs opacity-70">
              Also true in reverse: at 6% inflation prices double in about 12 years; a credit card at 36% doubles what you owe in about 2.
            </p>
          </>
        ) : <p className="text-sm opacity-60">Enter a rate above 0.</p>}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Financial independence (FIRE) number" intro="The corpus that could pay your expenses for life, based on the 4% rule and its stricter Indian variants." onGuide={() => go.guide('fire')} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <NumberField compact label="Expenses per month (today)" prefix="₹" step={5000} value={fire.expenses} onChange={n => setFire(f => ({ ...f, expenses: n }))} />
          <NumberField compact label="Already invested" prefix="₹" step={50000} value={fire.saved} onChange={n => setFire(f => ({ ...f, saved: n }))} />
          <NumberField compact label="Investing per month" prefix="₹" step={1000} value={fire.monthly} onChange={n => setFire(f => ({ ...f, monthly: n }))} />
          <NumberField compact label="Return above inflation" suffix="% a year" step={0.5} max={15} value={fire.realRate} onChange={n => setFire(f => ({ ...f, realRate: n }))} />
          <div className="flex flex-col gap-1">
            <span className="text-xs opacity-70">Multiple of yearly costs</span>
            <SlideSwitch label="Multiple of yearly costs" value={String(fire.multiple)} onChange={v => setFire(f => ({ ...f, multiple: Number(v) }))}
              options={[{ id: '25', label: '25×' }, { id: '30', label: '30×' }, { id: '33', label: '33×' }]} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Your FIRE number" value={inrShort(fireTarget)} sub={`${fire.multiple} × ${inr(fire.expenses * 12)} a year, in today’s money`} />
          <Stat label="Time to get there" value={fireMonths === null ? 'Not within 100 years' : fireMonths === 0 ? 'Already there ✓' : duration(fireMonths)}
            sub={fireMonths ? `${Math.round((fire.saved / fireTarget) * 100)}% of the way now` : undefined} />
        </div>
        <p className="text-xs opacity-60">25× comes from US studies of 30-year retirements; 30–33× leaves room for Indian inflation and longer retirements. Use a return above inflation, since the target is in today’s money.</p>
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Asset mix by age" intro="A simple starting point for how much to keep in equity (shares) versus safer debt." onGuide={() => go.guide('asset-allocation')} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-28"><NumberField compact label="Your age" min={15} max={90} value={age} onChange={setAge} /></div>
          <div className="flex flex-col gap-1">
            <span className="text-xs opacity-70">Rule</span>
            <SlideSwitch label="Rule" value={base} onChange={setBase}
              options={[{ id: '100', label: '100 − age' }, { id: '110', label: '110 − age' }, { id: '120', label: '120 − age' }]} />
          </div>
        </div>
        <div className="max-w-[22rem] w-full mx-auto">
          <BoxGrid boxes={Array.from({ length: 100 }, (_, i) => (i < equity ? PALETTE[0] : PALETTE[1]))}
            label={`${equity}% equity, ${100 - equity}% debt`} titleOf={c => (c === PALETTE[0] ? 'Equity · 1%' : 'Debt · 1%')} />
        </div>
        <Legend items={[
          { color: PALETTE[0], name: 'Equity (index funds, shares)', value: `${equity}%` },
          { color: PALETTE[1], name: 'Debt (PPF, EPF, FDs, bonds)', value: `${100 - equity}%` },
        ]} />
        <p className="text-xs opacity-60">Use 110 or 120 if you have a long horizon and can sit through big falls without selling. Your goals matter more than any formula.</p>
      </section>
    </div>
  );
}
