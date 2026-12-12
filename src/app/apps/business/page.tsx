'use client'

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Topnav from "@/components/Topnav";
import Container from "@/components/Container";
import { ProfitVsSalesChart, SensitivityChart } from "./Charts";
import WeakSpots from "./WeakSpots";
import { InfoButton, type HelpKey } from "./fieldHelp";
import {
  EMPTY_INPUTS, OPTIONAL_DEFAULTS, SAMPLE_INPUTS, calculate, formatMonths, formatNum, formatPct, formatRs, validateInputs,
  type BusinessInputs, type BusinessResult, type Verdict,
} from "@/utils/businessUtils";

const STORAGE_KEY = 'business-analysis-v1';

type Scenario = { id: string; name: string; inputs: BusinessInputs };

// ---------- Small building blocks ----------

function NumberField({ label, hint, value, onChange, error, suffix, defaultNote, helpKey }: {
  label: string; helpKey: HelpKey; hint?: string; value: string; onChange: (v: string) => void; error?: string; suffix?: string; defaultNote?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}<InfoButton helpKey={helpKey} /></span>
      {hint && <span className="text-xs opacity-60 -mt-1">{hint}</span>}
      <span className={`flex items-center border rounded-md bg-field_color focus-within:border-border_active ${error ? 'border-red-500' : 'border-border_color'}`}>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-invalid={!!error}
          className="w-full p-2 bg-transparent outline-none text-sm"
        />
        {suffix && <span className="pr-2 text-xs opacity-60 whitespace-nowrap">{suffix}</span>}
      </span>
      {value.trim() === '' && defaultNote && <span className="text-xs opacity-60">Using default: {defaultNote}</span>}
      {error && <span role="alert" className="text-xs text-red-500">{error}</span>}
    </label>
  );
}

const VERDICT_STYLE: Record<Verdict, { box: string; label: string }> = {
  'GO': { box: 'bg-green-600 text-white', label: 'Worth doing' },
  'CAUTION': { box: 'bg-yellow-400 text-black', label: 'Possible, but fix the weak spots' },
  'NO-GO': { box: 'bg-red-600 text-white', label: 'Not worth doing as planned' },
};

function KeyCard({ label, value, sub, tone, row }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad'; row?: BreakdownRow }) {
  return (
    <div className="border border-border_color rounded-lg p-3 bg-field_color break-inside-avoid">
      <div className="text-xs flex items-center"><span className="opacity-70">{label}</span>{row && <InfoButton helpKey={row.help} live={row.live} formula={row.formula} />}</div>
      <div className={`text-xl font-semibold mt-0.5 ${tone === 'bad' ? 'text-red-600' : ''}`}>{value}</div>
      {sub && <div className="text-xs mt-0.5">{sub}</div>}
    </div>
  );
}

type BreakdownRow = { label: string; value: string; formula: string; help: HelpKey; live?: string };

function breakdownRows(r: BusinessResult): BreakdownRow[] {
  const be = Number.isFinite(r.breakEvenUnits);
  const rs = (n: number) => formatRs(n, true);
  const extras = r.variable - r.baseVariable;
  const roiLive = (n: 12 | 24 | 36) => {
    const total = (r.roi[n] / 100) * r.initial + r.initial;
    return `(${formatRs(total)} − ${formatRs(r.initial)}) ÷ ${formatRs(r.initial)} × 100 = ${formatPct(r.roi[n])}`;
  };
  return [
    { label: 'Effective variable cost / unit', value: rs(r.variable), formula: 'Variable cost + delivery/packaging + commission % × price', help: 'mEffectiveVariable',
      live: `${rs(r.baseVariable)} + ${rs(extras)} extra per-sale costs = ${rs(r.variable)}` },
    { label: 'Monthly costs (fixed + marketing)', value: formatRs(r.totalMonthlyCost), formula: `${formatRs(r.fixed)} + ${formatRs(r.marketing)}`, help: 'mMonthlyCosts',
      live: `${formatRs(r.fixed)} + ${formatRs(r.marketing)} = ${formatRs(r.totalMonthlyCost)}` },
    { label: 'Contribution margin / unit', value: `${rs(r.contributionMargin)} (${formatPct(r.marginPct)})`, formula: 'Price − Variable cost; Margin % = CM ÷ Price', help: 'mContributionMargin',
      live: `${rs(r.price)} − ${rs(r.variable)} = ${rs(r.contributionMargin)}; ${rs(r.contributionMargin)} ÷ ${rs(r.price)} = ${formatPct(r.marginPct)}` },
    { label: 'Break-even units / month', value: be ? formatNum(Math.ceil(r.breakEvenUnits)) : 'Never (margin ≤ 0)', formula: 'Monthly costs ÷ Contribution margin', help: 'mBreakEvenUnits',
      live: be ? `${formatRs(r.totalMonthlyCost)} ÷ ${rs(r.contributionMargin)} = ${formatNum(r.breakEvenUnits, true)} → ${formatNum(Math.ceil(r.breakEvenUnits))} units (you expect ${formatNum(r.sales)})` : 'Contribution margin is 0 or negative, so no sales volume can break even.' },
    { label: 'Break-even revenue / month', value: be ? formatRs(r.breakEvenRevenue) : '—', formula: 'Break-even units × Price', help: 'mBreakEvenRevenue',
      live: be ? `${formatNum(r.breakEvenUnits, true)} × ${rs(r.price)} = ${formatRs(r.breakEvenRevenue)}` : undefined },
    { label: 'Monthly revenue', value: formatRs(r.monthlyRevenue), formula: 'Sales × Price', help: 'mMonthlyRevenue',
      live: `${formatNum(r.sales)} × ${rs(r.price)} = ${formatRs(r.monthlyRevenue)}` },
    { label: 'Monthly profit (before tax)', value: formatRs(r.monthlyProfit), formula: '(Sales × CM) − Monthly costs', help: 'mProfitBeforeTax',
      live: `(${formatNum(r.sales)} × ${rs(r.contributionMargin)}) − ${formatRs(r.totalMonthlyCost)} = ${formatRs(r.monthlyProfit)}` },
    { label: 'Monthly profit (after tax)', value: formatRs(r.monthlyProfitAfterTax), formula: `Profit × (1 − ${r.taxRate}%) when profit > 0`, help: 'mProfitAfterTax',
      live: r.monthlyProfit > 0 ? `${formatRs(r.monthlyProfit)} × (1 − ${r.taxRate}%) = ${formatRs(r.monthlyProfitAfterTax)}` : `${formatRs(r.monthlyProfit)} (no tax on a loss)` },
    { label: 'Payback period', value: formatMonths(r.paybackMonths), formula: 'Initial investment ÷ Monthly profit (after tax)', help: 'mPayback',
      live: r.monthlyProfitAfterTax > 0 ? `${formatRs(r.initial)} ÷ ${formatRs(r.monthlyProfitAfterTax)} ≈ ${formatMonths(r.paybackMonths)}${r.growthRate ? ` (with ${r.growthRate}%/yr growth)` : ''}` : 'Monthly profit is zero or negative, so the investment is never repaid.' },
    { label: 'ROI 12 months', value: formatPct(r.roi[12]), formula: '(Total profit in 12 months − Initial) ÷ Initial × 100', help: 'mRoi', live: roiLive(12) },
    { label: 'ROI 24 months', value: formatPct(r.roi[24]), formula: '(Total profit in 24 months − Initial) ÷ Initial × 100', help: 'mRoi', live: roiLive(24) },
    { label: 'ROI 36 months', value: formatPct(r.roi[36]), formula: '(Total profit in 36 months − Initial) ÷ Initial × 100', help: 'mRoi', live: roiLive(36) },
    { label: `NPV (${r.horizon} months)`, value: formatRs(r.npv), formula: `−Initial + Σ profitₘ ÷ (1 + r)ᵐ, r = monthly equivalent of ${r.discountRate}%/yr`, help: 'mNpv',
      live: `−${formatRs(r.initial)} + ${formatRs(r.npv + r.initial)} (today's value of ${r.horizon} months of profit at ${r.discountRate}%/yr) = ${formatRs(r.npv)}` },
    { label: 'IRR (monthly / annual)', value: r.irrMonthly === null ? 'Not reached' : `${formatPct(r.irrMonthly * 100, 2)} / ${formatPct(r.irrAnnual)}`, formula: 'Rate where NPV = 0; Annual = (1 + monthly)¹² − 1', help: 'mIrr',
      live: r.irrMonthly === null ? `Profits over ${r.horizon} months never repay ${formatRs(r.initial)}, so there is no rate that makes NPV = 0.` : `(1 + ${formatPct(r.irrMonthly * 100, 2)})¹² − 1 = ${formatPct(r.irrAnnual)} vs loan rate ${r.loanRate}%` },
    { label: 'CAC', value: r.cac === null ? 'Not available (no marketing spend)' : rs(r.cac), formula: 'Marketing spend ÷ New customers', help: 'mCac',
      live: r.cac === null ? undefined : `${formatRs(r.marketing)} ÷ ${formatNum(r.newCustomers)} = ${rs(r.cac)}` },
    { label: 'LTV', value: rs(r.ltv), formula: 'Contribution margin × Repeat purchases', help: 'mLtv',
      live: `${rs(r.contributionMargin)} × ${formatNum(r.repeatPurchases, true)} = ${rs(r.ltv)}` },
    { label: 'LTV : CAC', value: r.ltvCac === null ? '—' : `${r.ltvCac.toFixed(2)} (${r.ltvCacVerdict})`, formula: 'LTV ÷ CAC; < 3 Weak, 3–5 Good, > 5 Excellent', help: 'mLtvCac',
      live: r.ltvCac === null || r.cac === null ? undefined : `${rs(r.ltv)} ÷ ${rs(r.cac)} = ${r.ltvCac.toFixed(2)} → ${r.ltvCacVerdict}` },
  ];
}

// ---------- Page ----------

export default function BusinessPage() {
  const [inputs, setInputs] = useState<BusinessInputs>(EMPTY_INPUTS);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [scenarioName, setScenarioName] = useState('');
  const [loaded, setLoaded] = useState(false);

  // Restore the last session from this browser
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.inputs) setInputs({ ...EMPTY_INPUTS, ...saved.inputs });
      if (Array.isArray(saved?.scenarios)) setScenarios(saved.scenarios);
    } catch { /* ignore corrupt storage */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ inputs, scenarios }));
  }, [inputs, scenarios, loaded]);

  const setField = <K extends keyof BusinessInputs>(key: K, value: BusinessInputs[K]) =>
    setInputs(prev => ({ ...prev, [key]: value }));

  const errors = useMemo(() => validateInputs(inputs), [inputs]);
  const valid = Object.keys(errors).length === 0;
  const result = useMemo(() => (valid ? calculate(inputs) : null), [inputs, valid]);

  // Only show "required" errors once the user has started typing
  const touched = (['initialInvestment', 'fixedCost', 'variableCost', 'price', 'sales'] as const).some(k => inputs[k] !== '');
  const err = (k: keyof BusinessInputs) => (touched ? errors[k] : undefined);

  const saveScenario = () => {
    if (!valid) return;
    const name = scenarioName.trim() || `Scenario ${scenarios.length + 1}`;
    setScenarios(s => [...s, { id: `${Date.now()}`, name, inputs }]);
    setScenarioName('');
  };

  return (
    <div className="w-full">
      <style>{`
        @media print {
          #main-sidenav, button[aria-controls="main-sidenav"], header, .print\\:hidden { display: none !important; }
          .business-scroll { height: auto !important; overflow: visible !important; }
          body { background: white !important; }
        }
      `}</style>

      <Topnav>
        <Link href="/apps" className="text-sm opacity-70 md:hover:opacity-100 print:hidden" aria-label="Back to Apps">← Apps</Link>
        <h1 className="font-semibold">Business Analyzer</h1>
        <div className="flex items-center gap-2 ml-auto print:hidden">
          <button type="button" onClick={() => setInputs(SAMPLE_INPUTS)} className="px-2 py-1 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover">Load sample</button>
          <button type="button" onClick={() => setInputs(EMPTY_INPUTS)} className="px-2 py-1 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover">Reset</button>
          <button type="button" disabled={!result} onClick={() => window.print()} className="px-2 py-1 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40">Export / Print</button>
        </div>
      </Topnav>

      <Container className="business-scroll scroll-stable px-3 xl:px-6 pb-10 text-text_color">
        <div id="business-report" className="max-w-6xl mx-auto pt-4">
          <p className="text-sm opacity-75 mb-4 print:hidden">
            Enter your business numbers. The tool works out instantly whether it is worth doing, then tells you what extra data would sharpen the answer. Everything stays in this browser.
          </p>

          {/* ---------- Step 1: Inputs ---------- */}
          <section className="grid gap-4 lg:grid-cols-2 print:hidden" aria-label="Inputs">
            <fieldset className="border border-border_color rounded-lg p-4">
              <legend className="px-1 font-semibold">Mandatory</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <NumberField helpKey="initialInvestment" label="Initial investment" hint="One-time setup cost" suffix="Rs" value={inputs.initialInvestment} onChange={v => setField('initialInvestment', v)} error={err('initialInvestment')} />
                <NumberField helpKey="fixedCost" label="Fixed cost / month" hint="Rent, salary, internet…" suffix="Rs" value={inputs.fixedCost} onChange={v => setField('fixedCost', v)} error={err('fixedCost')} />
                <NumberField helpKey="variableCost" label="Variable cost / unit" hint="Cost to make or buy 1 unit" suffix="Rs" value={inputs.variableCost} onChange={v => setField('variableCost', v)} error={err('variableCost')} />
                <NumberField helpKey="price" label="Selling price / unit" suffix="Rs" value={inputs.price} onChange={v => setField('price', v)} error={err('price')} />
                <NumberField helpKey="sales" label="Expected sales / month" suffix="units" value={inputs.sales} onChange={v => setField('sales', v)} error={err('sales')} />
                <label className="flex flex-col gap-1">
                  <span className="text-sm font-medium">Time horizon<InfoButton helpKey="horizon" /></span>
                  <select value={inputs.horizon} onChange={e => setField('horizon', e.target.value)} className="p-2 border border-border_color rounded-md bg-field_color text-sm outline-none focus:border-border_active">
                    <option value="12">12 months</option>
                    <option value="24">24 months</option>
                    <option value="36">36 months</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs mt-3">
                <input type="checkbox" checked={inputs.hasSalesProof} onChange={e => setField('hasSalesProof', e.target.checked)} />
                My sales estimate is backed by pre-orders or past sales
                <InfoButton helpKey="hasSalesProof" />
              </label>
            </fieldset>

            <fieldset className="border border-border_color rounded-lg p-4">
              <legend className="px-1 font-semibold">Optional <span className="font-normal text-xs opacity-60">(defaults used when blank)</span></legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <NumberField helpKey="discountRate" label="Discount rate (NPV)" suffix="%/yr" value={inputs.discountRate} onChange={v => setField('discountRate', v)} defaultNote={`${OPTIONAL_DEFAULTS.discountRate}%`} />
                <NumberField helpKey="loanRate" label="Loan interest rate" suffix="%/yr" value={inputs.loanRate} onChange={v => setField('loanRate', v)} defaultNote={`${OPTIONAL_DEFAULTS.loanRate}%`} />
                <NumberField helpKey="marketingSpend" label="Marketing spend / month" suffix="Rs" value={inputs.marketingSpend} onChange={v => setField('marketingSpend', v)} defaultNote="Rs 0" />
                <NumberField helpKey="newCustomers" label="New customers / month from marketing" value={inputs.newCustomers} onChange={v => setField('newCustomers', v)} defaultNote={`${inputs.sales || '—'} (= expected sales)`} />
                <NumberField helpKey="repeatPurchases" label="Repeat purchases / customer" value={inputs.repeatPurchases} onChange={v => setField('repeatPurchases', v)} defaultNote={`${OPTIONAL_DEFAULTS.repeatPurchases}`} />
                <NumberField helpKey="taxRate" label="Tax rate" suffix="%" value={inputs.taxRate} onChange={v => setField('taxRate', v)} defaultNote={`${OPTIONAL_DEFAULTS.taxRate}%`} />
                <NumberField helpKey="growthRate" label="Sales growth" suffix="%/yr" value={inputs.growthRate} onChange={v => setField('growthRate', v)} defaultNote={`${OPTIONAL_DEFAULTS.growthRate}%`} />
              </div>
            </fieldset>
          </section>

          {!result && (
            <div className="mt-6 border border-dashed border-border_color rounded-lg p-6 text-center text-sm opacity-75">
              Fill in all mandatory fields to see the analysis, or press <b>Load sample</b> to try it out.
            </div>
          )}

          {result && <Results r={result} inputs={inputs} setField={setField} />}

          {/* ---------- Scenarios ---------- */}
          <section className="mt-8 print:hidden" aria-labelledby="scenario-heading">
            <h3 id="scenario-heading" className="text-lg font-semibold">Scenarios</h3>
            <p className="text-xs opacity-75 mb-3">Save the current inputs (e.g. Low / Base / High sales) and compare them side by side.</p>
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-sm font-medium">Name<InfoButton helpKey="scenarioName" /></span>
              <input
                value={scenarioName}
                onChange={e => setScenarioName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveScenario(); }}
                placeholder={`Scenario ${scenarios.length + 1}`}
                aria-label="Scenario name"
                className="p-2 border border-border_color rounded-md bg-field_color text-sm outline-none focus:border-border_active"
              />
              <button type="button" disabled={!valid} onClick={saveScenario} className="px-3 py-2 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40">Save current</button>
            </div>
          </section>
          {scenarios.length > 0 && <ScenarioCompare scenarios={scenarios} onLoad={s => setInputs({ ...EMPTY_INPUTS, ...s.inputs })} onDelete={id => setScenarios(list => list.filter(s => s.id !== id))} />}
        </div>
      </Container>
    </div>
  );
}

function Results({ r, inputs, setField }: { r: BusinessResult; inputs: BusinessInputs; setField: <K extends keyof BusinessInputs>(key: K, value: BusinessInputs[K]) => void }) {
  const v = VERDICT_STYLE[r.verdict];
  const rows = breakdownRows(r);
  const row = (help: HelpKey, label?: string) => rows.find(x => x.help === help && (!label || x.label === label));
  return (
    <>
      {/* ---------- Step 3: Dashboard ---------- */}
      <section className="mt-6" aria-label="Results">
        <h2 className="hidden print:block text-xl font-semibold mb-3">Business Feasibility Report</h2>

        <div className={`rounded-xl p-5 ${v.box} break-inside-avoid`} role="status">
          <div className="flex flex-wrap items-baseline gap-x-4">
            <span className="text-4xl font-bold tracking-tight">{r.verdict}</span>
            <span className="text-lg font-medium">{v.label}</span>
          </div>
          <ul className="mt-2 text-sm list-disc pl-5 space-y-0.5">
            {r.verdictReasons.map(reason => <li key={reason}>{reason}</li>)}
          </ul>
        </div>

        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-6 mt-4">
          <KeyCard row={row('mProfitBeforeTax')} label="Monthly profit" value={formatRs(r.monthlyProfit)} tone={r.monthlyProfit < 0 ? 'bad' : undefined} sub={`After tax: ${formatRs(r.monthlyProfitAfterTax)}`} />
          <KeyCard row={row('mBreakEvenUnits')} label="Break-even units" value={Number.isFinite(r.breakEvenUnits) ? formatNum(Math.ceil(r.breakEvenUnits)) : 'Never'} sub={Number.isFinite(r.breakEvenUnits) ? `${formatRs(r.breakEvenRevenue)} revenue` : 'Margin ≤ 0'} />
          <KeyCard row={row('mPayback')} label="Payback" value={formatMonths(r.paybackMonths)} tone={r.paybackMonths > 24 ? 'bad' : undefined} />
          <KeyCard row={row('mNpv')} label={`NPV (${r.horizon} mo)`} value={formatRs(r.npv)} tone={r.npv < 0 ? 'bad' : undefined} sub={`at ${r.discountRate}%/yr`} />
          <KeyCard row={row('mIrr')} label="IRR (annual)" value={formatPct(r.irrAnnual)} tone={r.irrAnnual !== null && r.irrAnnual < r.loanRate ? 'bad' : undefined} sub={r.irrMonthly === null ? 'Not reached' : `${formatPct(r.irrMonthly * 100, 2)} monthly`} />
          <KeyCard row={row('mRoi', 'ROI 36 months')} label="ROI (36 months)" value={formatPct(r.roi[36])} tone={r.roi[36] < 0 ? 'bad' : undefined} sub={`12 mo ${formatPct(r.roi[12], 0)} · 24 mo ${formatPct(r.roi[24], 0)}`} />
        </div>

        <div className="grid gap-3 grid-cols-2 md:grid-cols-4 mt-3">
          <KeyCard row={row('mContributionMargin')} label="Contribution margin" value={formatRs(r.contributionMargin, true)} sub={formatPct(r.marginPct)} tone={r.contributionMargin <= 0 ? 'bad' : undefined} />
          <KeyCard row={row('mCac')} label="CAC" value={r.cac === null ? '—' : formatRs(r.cac, true)} sub={r.cac === null ? 'Add marketing spend' : undefined} />
          <KeyCard row={row('mLtv')} label="LTV" value={formatRs(r.ltv, true)} />
          <KeyCard row={row('mLtvCac')} label="LTV : CAC" value={r.ltvCac === null ? '—' : r.ltvCac.toFixed(2)} sub={r.ltvCacVerdict ?? undefined} tone={r.ltvCacVerdict === 'Weak' ? 'bad' : undefined} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2 mt-6">
          <div className="border border-border_color rounded-lg p-4 bg-field_color break-inside-avoid"><ProfitVsSalesChart r={r} /></div>
          <div className="border border-border_color rounded-lg p-4 bg-field_color break-inside-avoid"><SensitivityChart r={r} /></div>
        </div>

        {/* ---------- Step 2: Breakdown ---------- */}
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <div className="lg:col-span-2 border border-border_color rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="text-left font-semibold p-3 pb-1">Full calculation breakdown</caption>
              <thead>
                <tr className="text-left text-xs opacity-70 border-b border-border_color">
                  <th className="px-3 py-2 font-medium">Metric</th>
                  <th className="px-3 py-2 font-medium text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {breakdownRows(r).map(row => (
                  <tr key={row.label} className="border-b border-border_color last:border-b-0">
                    <td className="px-3 py-1.5">{row.label}<InfoButton helpKey={row.help} live={row.live} formula={row.formula} /></td>
                    <td className="px-3 py-1.5 text-right font-medium whitespace-nowrap tabular-nums">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-border_color rounded-lg overflow-x-auto self-start">
            <table className="w-full text-sm">
              <caption className="text-left font-semibold p-3 pb-1">Sensitivity analysis</caption>
              <thead>
                <tr className="text-left text-xs opacity-70 border-b border-border_color">
                  <th className="px-3 py-2 font-medium">Scenario</th>
                  <th className="px-3 py-2 font-medium text-right">Monthly profit</th>
                </tr>
              </thead>
              <tbody>
                {r.sensitivity.map(row => (
                  <tr key={row.label} className="border-b border-border_color last:border-b-0">
                    <td className="px-3 py-1.5">{row.label}</td>
                    <td className={`px-3 py-1.5 text-right font-medium tabular-nums whitespace-nowrap ${row.profit < 0 ? 'text-red-600' : ''}`}>{formatRs(row.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------- Step 4: Weak spots ---------- */}
      <WeakSpots r={r} inputs={inputs} setField={setField} />
    </>
  );
}

function ScenarioCompare({ scenarios, onLoad, onDelete }: { scenarios: Scenario[]; onLoad: (s: Scenario) => void; onDelete: (id: string) => void }) {
  const results = scenarios.map(s => ({ s, r: calculate(s.inputs) }));
  const rows: { label: string; get: (r: BusinessResult) => string }[] = [
    { label: 'Verdict', get: r => r.verdict },
    { label: 'Expected sales / month', get: r => formatNum(r.sales) },
    { label: 'Price / unit', get: r => formatRs(r.price) },
    { label: 'Variable cost / unit', get: r => formatRs(r.variable, true) },
    { label: 'Monthly profit', get: r => formatRs(r.monthlyProfit) },
    { label: 'Break-even units', get: r => Number.isFinite(r.breakEvenUnits) ? formatNum(Math.ceil(r.breakEvenUnits)) : 'Never' },
    { label: 'Payback', get: r => formatMonths(r.paybackMonths) },
    { label: 'NPV', get: r => formatRs(r.npv) },
    { label: 'IRR (annual)', get: r => formatPct(r.irrAnnual) },
    { label: 'ROI (36 months)', get: r => formatPct(r.roi[36]) },
    { label: 'LTV : CAC', get: r => r.ltvCac === null ? '—' : r.ltvCac.toFixed(2) },
  ];
  return (
    <div className="mt-3 border border-border_color rounded-lg overflow-x-auto print:hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border_color">
            <th className="px-3 py-2 text-left text-xs font-medium opacity-70">Metric</th>
            {results.map(({ s }) => (
              <th key={s.id} className="px-3 py-2 text-right align-bottom">
                <div className="font-semibold">{s.name}</div>
                <div className="flex gap-2 justify-end text-xs font-normal mt-0.5">
                  <button type="button" className="underline" onClick={() => onLoad(s)}>Load</button>
                  <button type="button" className="underline opacity-70" onClick={() => onDelete(s.id)}>Delete</button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.label} className="border-b border-border_color last:border-b-0">
              <td className="px-3 py-1.5">{row.label}</td>
              {results.map(({ s, r }) => (
                <td key={s.id} className="px-3 py-1.5 text-right tabular-nums whitespace-nowrap">{row.get(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
