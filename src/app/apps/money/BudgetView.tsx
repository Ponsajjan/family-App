import SlideSwitch from "@/components/SlideSwitch";
import {
  BUDGET_CATEGORIES, BUDGET_RULES, DEFAULT_BUDGET, bucketTotal, budgetBoxes, duration, inr, spent, type Budget,
} from "@/utils/moneyUtils";
import { BoxGrid, CardHead, Legend, NumberField, Stat, card, isNum, useStored, type Go } from "./ui";

const okBudget = (v: unknown) => {
  const b = v as Budget;
  return !!b && isNum(b.income) && typeof b.rule === 'string' && !!b.amounts && typeof b.amounts === 'object';
};

type Fund = { months: number; saved: number };
const okFund = (v: unknown) => isNum((v as Fund)?.months) && isNum((v as Fund)?.saved);

export default function BudgetView({ go }: { go: Go }) {
  const [budget, setBudget] = useStored<Budget>('budget', DEFAULT_BUDGET, okBudget);
  const [fund, setFund] = useStored<Fund>('fund', { months: 6, saved: 50000 }, okFund);

  const total = spent(budget);
  const left = budget.income - total;
  const boxes = budgetBoxes(budget);
  // Boxes past 100 are drawn as hatched “over income” boxes, not as a category.
  const main = boxes.slice(0, 100), over = boxes.slice(100);
  const colorOf = (id: string | null) => BUDGET_CATEGORIES.find(c => c.id === id)?.color ?? null;
  const nameOfColor = (color: string | null) => BUDGET_CATEGORIES.find(c => c.color === color)?.name ?? 'Not planned yet';
  const perBox = budget.income / 100;
  const rule = BUDGET_RULES.find(r => r.id === budget.rule) ?? BUDGET_RULES[0];
  const pct = (v: number) => (budget.income > 0 ? (v / budget.income) * 100 : 0);

  const essentials = bucketTotal(budget, ['needs', 'debt']);
  const target = essentials * fund.months;
  const covered = essentials > 0 ? fund.saved / essentials : 0;
  const saving = budget.amounts.invest || 0;
  const toGo = Math.max(0, target - fund.saved);

  const setAmount = (id: string, n: number) => setBudget(b => ({ ...b, amounts: { ...b.amounts, [id]: n } }));

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-4`}>
        <CardHead title="Your month" intro="Your take-home pay and where it goes in a typical month. Rough numbers are fine." onGuide={() => go.guide('zero-based')} />
        <NumberField label="Take-home pay per month" prefix="₹" value={budget.income} step={1000} onChange={n => setBudget(b => ({ ...b, income: n }))} />
        <div className="grid sm:grid-cols-2 gap-3">
          {BUDGET_CATEGORIES.map(c => (
            <NumberField key={c.id} compact hint={c.hint} prefix="₹" step={500} value={budget.amounts[c.id] ?? 0} onChange={n => setAmount(c.id, n)}
              label={c.name} marker={c.color} />
          ))}
        </div>
        <p role="status" className={`text-sm p-2 rounded-md border ${left < 0 ? 'border-2 border-border_active font-medium' : 'border-border_color'}`}>
          {left > 0 && <>✓ {inr(left)} is not planned for anything yet. Zero-based budgeting would plan it too, for example as savings.</>}
          {left === 0 && <>✓ Every rupee is planned for: a zero-based budget.</>}
          {left < 0 && <>⚠ You plan to spend {inr(-left)} more than you earn. That gap usually ends up on a credit card.</>}
        </p>
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Where every ₹100 goes" intro={<>Each box is 1% of your income ({inr(perBox)}). Empty boxes are money you haven’t planned.</>} />
        {budget.income > 0 ? (
          <>
            <div className="max-w-[22rem] w-full mx-auto">
              <BoxGrid boxes={main.map(colorOf)} label={`Budget in 100 boxes: ${BUDGET_CATEGORIES.map(c => `${c.name} ${Math.round(pct(budget.amounts[c.id] || 0))}%`).join(', ')}`}
                titleOf={c => `${nameOfColor(c)} · ${inr(perBox)}`} />
            </div>
            {over.length > 0 && (
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium">⚠ Spending beyond your income ({over.length} more boxes)</p>
                <div className="max-w-[22rem] w-full mx-auto grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}
                  role="img" aria-label={`${over.length}% of income spent beyond what you earn`}>
                  {over.map((_, i) => (
                    <span key={i} title={`Over income · ${inr(perBox)}`} className="block aspect-square rounded-[2px] border-2 border-text_color"
                      style={{ background: 'repeating-linear-gradient(45deg, rgba(var(--text_color)) 0 2px, transparent 2px 6px)' }} />
                  ))}
                </div>
              </div>
            )}
            <Legend items={[
              ...BUDGET_CATEGORIES.map(c => ({ color: c.color, name: c.name, value: `${inr(budget.amounts[c.id] || 0)} · ${Math.round(pct(budget.amounts[c.id] || 0))}%` })),
              ...(left > 0 ? [{ color: null, name: 'Not planned yet', value: `${inr(left)} · ${Math.round(pct(left))}%` }] : []),
            ]} />
          </>
        ) : <p className="text-sm opacity-60">Enter your take-home pay to see the boxes.</p>}
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Check against a rule" intro={<>{rule.idea} <span className="opacity-80">({rule.by})</span></>}
          onGuide={() => go.guide(rule.id === '80-20' ? 'pay-yourself-first' : rule.id)} />
        <SlideSwitch label="Budget rule" value={budget.rule} onChange={id => setBudget(b => ({ ...b, rule: id }))}
          options={BUDGET_RULES.map(r => ({ id: r.id, label: r.name }))} />
        <ul className="flex flex-col gap-3">
          {rule.targets.map(t => {
            const v = bucketTotal(budget, t.buckets);
            const p = pct(v);
            const good = t.atMost ? p <= t.pct + 0.5 : p >= t.pct - 0.5;
            const diff = Math.round(Math.abs(p - t.pct));
            return (
              <li key={t.label} className="flex flex-col gap-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{t.label}</span>
                  <span className="tabular-nums">
                    {Math.round(p)}% <span className="opacity-60">/ target {t.atMost ? 'at most ' : 'at least '}{t.pct}%</span>
                  </span>
                </div>
                <div className="relative h-3 rounded-sm bg-main_background border border-border_color overflow-hidden" aria-hidden="true">
                  <span className="absolute inset-y-0 left-0 bg-accent_color_hover rounded-r-[3px]" style={{ width: `${Math.min(100, p)}%` }} />
                  <span className="absolute -inset-y-1 border-l-[1.5px] border-dashed border-text_color" style={{ left: `${t.pct}%` }} />
                </div>
                <span className="text-xs opacity-80">
                  {good ? '✓ On track' : `✗ ${diff}% ${t.atMost ? 'over' : 'under'} (${inr(Math.abs(v - (t.pct / 100) * budget.income))})`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs opacity-60">The dashed line is the target. Loan EMIs count as needs in 50/30/20 and as debt in 70/20/10.</p>
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <CardHead title="Emergency fund" intro="Enough to cover essentials (needs and EMIs) for a few months, kept somewhere safe and easy to reach." onGuide={() => go.guide('emergency-fund')} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1 text-sm">
            <span>Months to cover</span>
            <SlideSwitch label="Months to cover" value={String(fund.months)} onChange={v => setFund(f => ({ ...f, months: Number(v) }))}
              options={["3", "6", "9", "12"].map(m => ({ id: m, label: m }))} />
          </div>
          <div className="w-44">
            <NumberField label="Saved so far" prefix="₹" step={5000} value={fund.saved} onChange={n => setFund(f => ({ ...f, saved: n }))} />
          </div>
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(fund.months, 12)}, minmax(0, 1fr))` }}
          role="img" aria-label={`${covered.toFixed(1)} of ${fund.months} months covered`}>
          {Array.from({ length: fund.months }, (_, i) => {
            const fill = Math.max(0, Math.min(1, covered - i));
            return (
              <span key={i} className="relative h-10 rounded-[3px] border border-border_color overflow-hidden" title={`Month ${i + 1}`}>
                <span className="absolute inset-y-0 left-0" style={{ width: `${fill * 100}%`, background: '#257de0' }} />
              </span>
            );
          })}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Essentials" value={inr(essentials)} sub="a month" />
          <Stat label="Covered" value={`${Math.min(covered, 99).toFixed(1)} mo`} sub={`of ${fund.months}`} />
          <Stat label="Still to save" value={inr(toGo)}
            sub={toGo === 0 ? 'Done ✓' : saving > 0 ? `about ${duration(Math.ceil(toGo / saving))} at ${inr(saving)}/month` : 'add savings above'} />
        </div>
      </section>
    </div>
  );
}
