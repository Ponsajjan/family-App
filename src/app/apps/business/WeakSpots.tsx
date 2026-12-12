'use client'

import { useState } from "react";
import { InfoButton, type HelpKey } from "./fieldHelp";
import { emi, formatNum, formatPct, formatRs, type BusinessInputs, type BusinessResult } from "@/utils/businessUtils";

type SetField = <K extends keyof BusinessInputs>(key: K, value: BusinessInputs[K]) => void;

function MiniField({ label, value, onChange, suffix, helpKey }: { label: string; helpKey: HelpKey; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs min-w-[9rem] flex-1">
      <span className="font-medium">{label}<InfoButton helpKey={helpKey} /></span>
      <span className="flex items-center border border-border_color rounded-md bg-main_background focus-within:border-border_active">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full p-1.5 bg-transparent outline-none text-sm"
        />
        {suffix && <span className="pr-2 opacity-60">{suffix}</span>}
      </span>
    </label>
  );
}

function Card({ title, why, asks, children }: { title: string; why: string; asks: string[]; children?: React.ReactNode }) {
  return (
    <li className="border border-border_color rounded-lg p-4 bg-field_color break-inside-avoid">
      <h4 className="font-semibold text-sm">{title}</h4>
      <p className="text-xs opacity-75 mt-0.5">{why}</p>
      <ul className="list-disc pl-5 mt-2 text-sm space-y-0.5">
        {asks.map(a => <li key={a}>{a}</li>)}
      </ul>
      {children && <div className="mt-3 flex flex-wrap gap-3 items-end print:hidden">{children}</div>}
    </li>
  );
}

const Result = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs w-full bg-main_background border border-border_color rounded-md px-2 py-1.5">{children}</p>
);

export default function WeakSpots({ r, inputs, setField }: { r: BusinessResult; inputs: BusinessInputs; setField: SetField }) {
  // Local helpers that do not map 1:1 onto a main input
  const [loan, setLoan] = useState({ amount: '', tenure: '' });
  const [season, setSeason] = useState({ peak: '', off: '', peakMonths: '3' });
  const [market, setMarket] = useState({ size: '', competitorPrice: '' });
  const [fixedParts, setFixedParts] = useState({ rent: '', salary: '', utilities: '', other: '' });

  const n = (v: string) => (v.trim() === '' ? 0 : Number(v) || 0);

  const worst = r.sensitivity[r.sensitivity.length - 1].profit;
  const ltvWeak = r.cac === null || (r.ltvCac !== null && r.ltvCac < 3);
  const irrLow = r.irrAnnual === null ? r.npv < 0 : r.irrAnnual < r.loanRate;

  const loanEmi = emi(n(loan.amount), r.loanRate, n(loan.tenure));
  const seasonalAvg = (n(season.peak) * n(season.peakMonths) + n(season.off) * (12 - n(season.peakMonths))) / 12;
  const fixedSum = n(fixedParts.rent) + n(fixedParts.salary) + n(fixedParts.utilities) + n(fixedParts.other);

  const cards: React.ReactNode[] = [];

  if (r.paybackMonths > 24) {
    cards.push(
      <Card key="payback" title="Payback is slow" why={`Payback: ${Number.isFinite(r.paybackMonths) ? r.paybackMonths.toFixed(1) + ' months' : 'never'} (target under 24).`}
        asks={['Can you reduce Initial Investment? What is it for? Breakdown: Machines / Stock / Setup / Licence', 'Can you start smaller with lower investment?']}>
        <MiniField helpKey="initialInvestment" label="New initial investment" suffix="Rs" value={inputs.initialInvestment} onChange={v => setField('initialInvestment', v)} />
      </Card>
    );
  }

  if (r.npv < 0) {
    cards.push(
      <Card key="npv" title="NPV is negative" why={`NPV over ${r.horizon} months: ${formatRs(r.npv)}.`}
        asks={['Realistic sales proof: Pre-orders, festival demand, competitor sales', 'Can you increase Price or reduce Variable Cost?']}>
        <MiniField helpKey="price" label="Selling price / unit" suffix="Rs" value={inputs.price} onChange={v => setField('price', v)} />
        <MiniField helpKey="variableCost" label="Variable cost / unit" suffix="Rs" value={inputs.variableCost} onChange={v => setField('variableCost', v)} />
        <MiniField helpKey="sales" label="Expected sales / month" value={inputs.sales} onChange={v => setField('sales', v)} />
      </Card>
    );
  }

  if (irrLow) {
    cards.push(
      <Card key="irr" title="Returns are below your loan rate" why={`IRR ${formatPct(r.irrAnnual)} vs loan rate ${r.loanRate}%.`}
        asks={['Loan amount, EMI, tenure: to calculate real cash flow after EMI']}>
        <MiniField helpKey="loanAmount" label="Loan amount" suffix="Rs" value={loan.amount} onChange={v => setLoan(s => ({ ...s, amount: v }))} />
        <MiniField helpKey="loanTenure" label="Tenure" suffix="months" value={loan.tenure} onChange={v => setLoan(s => ({ ...s, tenure: v }))} />
        <MiniField helpKey="loanRate" label="Loan interest rate" suffix="%/yr" value={inputs.loanRate} onChange={v => setField('loanRate', v)} />
        {loanEmi > 0 && (
          <Result>
            EMI: <b>{formatRs(loanEmi)}</b>/month · Cash flow after EMI: <b>{formatRs(r.monthlyProfitAfterTax - loanEmi)}</b>/month
            {r.monthlyProfitAfterTax - loanEmi < 0 && ' — profit does not cover the EMI.'}
          </Result>
        )}
      </Card>
    );
  }

  if (r.marginPct < 30) {
    cards.push(
      <Card key="margin" title="Contribution margin is thin" why={`Margin: ${formatPct(r.marginPct)} (target 30%+).`}
        asks={['Supplier cost breakdown, bulk discount options, alternative suppliers']}>
        <MiniField helpKey="variableCost" label="Variable cost / unit (with bulk discount)" suffix="Rs" value={inputs.variableCost} onChange={v => setField('variableCost', v)} />
      </Card>
    );
  }

  if (ltvWeak) {
    cards.push(
      <Card key="cac" title={r.cac === null ? 'Customer acquisition cost is missing' : 'LTV:CAC is weak'}
        why={r.cac === null ? 'Without marketing spend we cannot tell if customers are worth what they cost to win.' : `LTV:CAC is ${r.ltvCac?.toFixed(2)} (target 3+).`}
        asks={['Marketing Spend, Ad platform, Conversion Rate, Repeat Purchase Rate']}>
        <MiniField helpKey="marketingSpend" label="Marketing spend / month" suffix="Rs" value={inputs.marketingSpend} onChange={v => setField('marketingSpend', v)} />
        <MiniField helpKey="newCustomers" label="New customers / month" value={inputs.newCustomers} onChange={v => setField('newCustomers', v)} />
        <MiniField helpKey="repeatPurchases" label="Repeat purchases / customer" value={inputs.repeatPurchases} onChange={v => setField('repeatPurchases', v)} />
      </Card>
    );
  }

  if (worst >= 0 && worst < r.monthlyProfit * 0.5) {
    cards.push(
      <Card key="season" title="Worst case is profitable, but only just" why={`Worst-case profit: ${formatRs(worst)}/month.`}
        asks={['Seasonality: Sales in Peak vs Off Season months']}>
        <MiniField helpKey="peakSales" label="Peak-month sales" value={season.peak} onChange={v => setSeason(s => ({ ...s, peak: v }))} />
        <MiniField helpKey="offSales" label="Off-season sales" value={season.off} onChange={v => setSeason(s => ({ ...s, off: v }))} />
        <MiniField helpKey="peakMonths" label="Peak months / year" value={season.peakMonths} onChange={v => setSeason(s => ({ ...s, peakMonths: v }))} />
        {seasonalAvg > 0 && (
          <Result>
            Year-round average: <b>{formatNum(seasonalAvg)}</b> units/month{' '}
            <button type="button" className="underline font-medium ml-1" onClick={() => setField('sales', String(Math.round(seasonalAvg)))}>Use as expected sales</button>
          </Result>
        )}
      </Card>
    );
  }

  if (!inputs.hasSalesProof) {
    const share = n(market.size) > 0 ? (r.sales / n(market.size)) * 100 : null;
    const priceGap = n(market.competitorPrice) > 0 ? ((r.price - n(market.competitorPrice)) / n(market.competitorPrice)) * 100 : null;
    cards.push(
      <Card key="guess" title="Sales number is a guess" why="You have not marked your sales estimate as backed by proof."
        asks={['Market size, Competitor price, How will you get first 100 customers?']}>
        <MiniField helpKey="marketSize" label="Market size (units/month)" value={market.size} onChange={v => setMarket(s => ({ ...s, size: v }))} />
        <MiniField helpKey="competitorPrice" label="Competitor price" suffix="Rs" value={market.competitorPrice} onChange={v => setMarket(s => ({ ...s, competitorPrice: v }))} />
        {(share !== null || priceGap !== null) && (
          <Result>
            {share !== null && <>You need <b>{formatPct(share)}</b> of the market. </>}
            {priceGap !== null && <>Your price is <b>{formatPct(Math.abs(priceGap))} {priceGap >= 0 ? 'above' : 'below'}</b> the competitor.</>}
          </Result>
        )}
        <label className="flex items-center gap-2 text-xs w-full">
          <input type="checkbox" checked={inputs.hasSalesProof} onChange={e => setField('hasSalesProof', e.target.checked)} />
          My sales estimate is backed by pre-orders or past sales
          <InfoButton helpKey="hasSalesProof" />
        </label>
      </Card>
    );
  }

  // Always asked
  cards.push(
    <Card key="fixed" title="Fixed cost breakdown" why={`Currently ${formatRs(r.fixed)}/month as one number.`}
      asks={['Fixed cost breakdown: rent, salary, utilities, other']}>
      <MiniField helpKey="rent" label="Rent" suffix="Rs" value={fixedParts.rent} onChange={v => setFixedParts(s => ({ ...s, rent: v }))} />
      <MiniField helpKey="salary" label="Salaries" suffix="Rs" value={fixedParts.salary} onChange={v => setFixedParts(s => ({ ...s, salary: v }))} />
      <MiniField helpKey="utilities" label="Internet / power" suffix="Rs" value={fixedParts.utilities} onChange={v => setFixedParts(s => ({ ...s, utilities: v }))} />
      <MiniField helpKey="otherFixed" label="Other" suffix="Rs" value={fixedParts.other} onChange={v => setFixedParts(s => ({ ...s, other: v }))} />
      {fixedSum > 0 && (
        <Result>
          Total: <b>{formatRs(fixedSum)}</b>/month{' '}
          <button type="button" className="underline font-medium ml-1" onClick={() => setField('fixedCost', String(fixedSum))}>Use as fixed cost</button>
        </Result>
      )}
    </Card>,
    <Card key="other" title="Other per-sale costs" why="Small per-unit costs add up and are often forgotten."
      asks={['Any other monthly costs like delivery, packaging, platform commission?']}>
      <MiniField helpKey="extraVariableCost" label="Delivery + packaging / unit" suffix="Rs" value={inputs.extraVariableCost} onChange={v => setField('extraVariableCost', v)} />
      <MiniField helpKey="commissionPct" label="Platform commission" suffix="% of price" value={inputs.commissionPct} onChange={v => setField('commissionPct', v)} />
    </Card>
  );

  return (
    <section aria-labelledby="improve-heading" className="mt-8">
      <h3 id="improve-heading" className="text-lg font-semibold">Improve Your Analysis - Give Me These To Get Sharper Results</h3>
      <p className="text-xs opacity-75 mb-3">Each value you change here recalculates the whole report instantly.</p>
      <ul className="grid gap-3 md:grid-cols-2">{cards}</ul>
    </section>
  );
}
