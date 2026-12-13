import { useMemo, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import {
  DEFAULT_DEBTS, PALETTE, amortise, duration, inr, inrShort, minimumDueTrap, payoff, type Debt, type Strategy,
} from "@/utils/moneyUtils";
import LineChart from "./LineChart";
import { BoxGrid, CardHead, Legend, NumberField, Stat, btn, card, field, isNum, isObjOf, useStored, type Go } from "./ui";

const STRATEGIES: { id: Strategy; name: string; color: string; guide: string }[] = [
  { id: 'avalanche', name: 'Avalanche (highest rate first)', color: PALETTE[0], guide: 'avalanche' },
  { id: 'snowball', name: 'Snowball (smallest balance first)', color: PALETTE[1], guide: 'snowball' },
  { id: 'minimum', name: 'Minimums only', color: PALETTE[2], guide: 'minimum-due' },
];

const okDebts = (v: unknown) => Array.isArray(v) && v.every(d => d && typeof d.id === 'string' && typeof d.name === 'string' && isObjOf(d, ['balance', 'rate', 'min']));
type Loan = { amount: number; rate: number; years: number; extra: number };

export default function DebtView({ go }: { go: Go }) {
  const [debts, setDebts] = useStored<Debt[]>('debts', DEFAULT_DEBTS, okDebts);
  const [extra, setExtra] = useStored<number>('extra', 3000, isNum);
  const [loan, setLoan] = useStored<Loan>('loan', { amount: 2000000, rate: 8.5, years: 20, extra: 0 }, v => isObjOf(v, ['amount', 'rate', 'years', 'extra']));
  const [card2, setCard2] = useStored<{ balance: number; fixed: number }>('card', { balance: 50000, fixed: 5000 }, v => isObjOf(v, ['balance', 'fixed']));
  const [orderOf, setOrderOf] = useState<'avalanche' | 'snowball'>('avalanche');

  const results = useMemo(() => Object.fromEntries(STRATEGIES.map(s => [s.id, payoff(debts, extra, s.id)])) as Record<Strategy, ReturnType<typeof payoff>>, [debts, extra]);
  const stuck = debts.filter(d => d.balance > 0 && d.min <= d.balance * (d.rate / 12 / 100));
  const total = debts.reduce((t, d) => t + Math.max(0, d.balance), 0);
  const longest = Math.max(...STRATEGIES.map(s => results[s.id].balances.length));
  const cheapest = (['avalanche', 'snowball'] as const).reduce((a, b) => (results[b].interest < results[a].interest ? b : a));

  const update = (id: string, patch: Partial<Debt>) => setDebts(ds => ds.map(d => (d.id === id ? { ...d, ...patch } : d)));
  const add = () => setDebts(ds => [...ds, { id: `d${Date.now()}`, name: `Debt ${ds.length + 1}`, balance: 20000, rate: 18, min: 1000 }]);

  const months = Math.max(1, Math.round(loan.years * 12));
  const base = amortise(loan.amount, loan.rate, months);
  const withExtra = amortise(loan.amount, loan.rate, months, loan.extra);
  const interestBoxes = base.total > 0 ? Math.round((base.interest / base.total) * 100) : 0;

  const trap = minimumDueTrap(card2.balance);
  const fixedPlan = payoff([{ id: 'c', name: 'Card', balance: card2.balance, rate: 42, min: card2.fixed }], 0, 'minimum');

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-4`}>
        <CardHead title="Debt payoff planner" intro="List what you owe. Pay every minimum, then put the extra on one debt at a time. When a debt is cleared, its payment rolls onto the next." onGuide={() => go.guide('avalanche')} />
        <ul className="flex flex-col gap-2">
          {debts.map(d => (
            <li key={d.id} className="grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_0.8fr_1fr_auto] gap-2 items-end p-2 rounded-md border border-border_color bg-main_background">
              <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
                <span className="text-xs opacity-70">Name</span>
                <input className={field} value={d.name} maxLength={40} onChange={e => update(d.id, { name: e.target.value })} />
              </label>
              <NumberField compact label="Balance" prefix="₹" step={1000} value={d.balance} onChange={n => update(d.id, { balance: n })} />
              <NumberField compact label="Interest" suffix="% yr" step={0.5} max={60} value={d.rate} onChange={n => update(d.id, { rate: n })} />
              <NumberField compact label="Minimum" prefix="₹" step={500} value={d.min} onChange={n => update(d.id, { min: n })} />
              <button type="button" className={`${btn} !px-2`} aria-label={`Remove ${d.name}`} onClick={() => setDebts(ds => ds.filter(x => x.id !== d.id))}>×</button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-3">
          <button type="button" className={btn} onClick={add} disabled={debts.length >= 10}>+ Add a debt</button>
          <div className="w-48"><NumberField compact label="Extra you can pay each month" prefix="₹" step={500} value={extra} onChange={setExtra} /></div>
        </div>
        {stuck.length > 0 && (
          <p className="text-sm p-2 rounded-md border-2 border-border_active">
            ⚠ The minimum on {stuck.map(d => d.name).join(', ')} doesn’t even cover its monthly interest, so on its own it never gets paid off. Pay more on it first.
          </p>
        )}
        {total > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STRATEGIES.map(s => {
                const r = results[s.id];
                return (
                  <div key={s.id} className={`${card} !p-3 flex flex-col gap-0.5 ${s.id === cheapest ? 'border-2 !border-border_active' : ''}`}>
                    <span className="flex items-center gap-1.5 text-xs">
                      <span aria-hidden="true" className="inline-block w-3 h-[3px] rounded-full" style={{ background: s.color }} />
                      {s.name}
                    </span>
                    <span className="text-xl font-semibold">{r.months === null ? 'Never' : duration(r.months)}</span>
                    <span className="text-xs opacity-70 tabular-nums">{inr(r.interest)} interest{r.months === null ? ' in 50 years' : ''}</span>
                    {s.id === cheapest && <span className="text-xs font-medium">✓ Cheapest</span>}
                  </div>
                );
              })}
            </div>
            <LineChart label="Total debt left over time"
              series={STRATEGIES.map(s => ({ name: s.name, color: s.color, values: results[s.id].balances.slice(0, Math.min(longest, 241)) }))}
              yFormat={inrShort}
              xLabel={i => (i === 0 ? 'Today' : `Month ${i}`)}
              xTick={(i, n) => (i === 0 ? 'Now' : i === n - 1 ? `${i} mo` : i % (n > 72 ? 24 : n > 30 ? 12 : 6) === 0 ? `${i}` : null)}
              tableEvery={3} />
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Payoff order</h3>
                <SlideSwitch label="Payoff order for" value={orderOf} onChange={setOrderOf}
                  options={[{ id: 'avalanche', label: 'Avalanche' }, { id: 'snowball', label: 'Snowball' }]} />
              </div>
              <ol className="flex flex-col gap-1 text-sm">
                {results[orderOf].order.map((o, i) => {
                  const d = debts.find(x => x.id === o.id);
                  return (
                    <li key={o.id} className="flex items-center justify-between gap-2 p-2 rounded-md border border-border_color bg-main_background">
                      <span><span className="opacity-60 tabular-nums">{i + 1}.</span> {d?.name}</span>
                      <span className="text-xs opacity-80">cleared in month {o.month}</span>
                    </li>
                  );
                })}
              </ol>
              <p className="text-xs opacity-60">
                Avalanche costs least; snowball gives quicker wins, which keeps many people going.
                {' '}<button type="button" className="underline" onClick={() => go.guide('snowball')}>Compare them</button>
              </p>
            </div>
          </>
        )}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Loan EMI and prepayment" intro="See what a loan really costs, and how much a small extra payment each month saves." onGuide={() => go.guide('prepay')} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <NumberField compact label="Loan amount" prefix="₹" step={50000} value={loan.amount} onChange={n => setLoan(l => ({ ...l, amount: n }))} />
          <NumberField compact label="Interest" suffix="% a year" step={0.1} max={40} value={loan.rate} onChange={n => setLoan(l => ({ ...l, rate: n }))} />
          <NumberField compact label="Tenure" suffix="years" min={1} max={40} value={loan.years} onChange={n => setLoan(l => ({ ...l, years: n }))} />
          <NumberField compact label="Extra each month" prefix="₹" step={500} value={loan.extra} onChange={n => setLoan(l => ({ ...l, extra: n }))} />
        </div>
        {loan.amount > 0 && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="EMI" value={inr(base.emi)} sub="a month" />
              <Stat label="Total interest" value={inrShort(base.interest)} sub={`${(base.interest / loan.amount * 100).toFixed(0)}% of the loan`} />
              <Stat label="Total you pay" value={inrShort(base.total)} />
            </div>
            <p className="text-xs opacity-70">Every ₹100 you pay back over the loan:</p>
            <div className="max-w-[22rem] w-full mx-auto">
              <BoxGrid boxes={Array.from({ length: 100 }, (_, i) => (i < 100 - interestBoxes ? PALETTE[0] : PALETTE[1]))}
                label={`${100 - interestBoxes}% repays the loan, ${interestBoxes}% is interest`} titleOf={c => (c === PALETTE[0] ? 'Repays the loan · ₹1' : 'Interest · ₹1')} />
            </div>
            <Legend items={[
              { color: PALETTE[0], name: 'Repays what you borrowed', value: `₹${100 - interestBoxes}` },
              { color: PALETTE[1], name: 'Interest to the bank', value: `₹${interestBoxes}` },
            ]} />
            {loan.extra > 0 && (
              <p className="text-sm p-2 rounded-md border border-border_active">
                Paying {inr(loan.extra)} extra each month clears it <b>{duration(base.months - withExtra.months)}</b> sooner and saves <b>{inr(base.interest - withExtra.interest)}</b> in interest.
              </p>
            )}
          </>
        )}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="The credit card minimum-due trap" intro="Indian cards often charge about 3.5% a month (around 42% a year) and ask for a minimum of 5% of the balance." onGuide={() => go.guide('minimum-due')} />
        <div className="grid grid-cols-2 gap-3">
          <NumberField compact label="Card balance" prefix="₹" step={5000} value={card2.balance} onChange={n => setCard2(c => ({ ...c, balance: n }))} />
          <NumberField compact label="Or pay a fixed amount" prefix="₹" step={500} value={card2.fixed} onChange={n => setCard2(c => ({ ...c, fixed: n }))} suffix="/ month" />
        </div>
        {card2.balance > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Paying only the minimum" value={duration(trap.months)} sub={`${inr(trap.interest)} in interest`} />
            <Stat label={`Paying ${inr(card2.fixed)} a month`} value={fixedPlan.months === null ? 'Never' : duration(fixedPlan.months)}
              sub={fixedPlan.months === null ? 'doesn’t cover the interest' : `${inr(fixedPlan.interest)} in interest`} />
          </div>
        )}
        <p className="text-xs opacity-60">Assumes no new spending on the card. Late fees and GST on interest would make it worse.</p>
      </section>
    </div>
  );
}
