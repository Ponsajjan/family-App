// Business feasibility calculator: pure functions, no backend.

export type BusinessInputs = {
  // Mandatory
  initialInvestment: string;
  fixedCost: string;
  variableCost: string;
  price: string;
  sales: string;
  horizon: string; // "12" | "24" | "36"
  // Optional
  discountRate: string;
  loanRate: string;
  marketingSpend: string;
  newCustomers: string;
  repeatPurchases: string;
  taxRate: string;
  growthRate: string;
  // Extra detail collected from the "Improve your analysis" section
  extraVariableCost: string; // delivery + packaging per unit
  commissionPct: string; // platform commission, % of price
  hasSalesProof: boolean;
};

export const EMPTY_INPUTS: BusinessInputs = {
  initialInvestment: '',
  fixedCost: '',
  variableCost: '',
  price: '',
  sales: '',
  horizon: '36',
  discountRate: '',
  loanRate: '',
  marketingSpend: '',
  newCustomers: '',
  repeatPurchases: '',
  taxRate: '',
  growthRate: '',
  extraVariableCost: '',
  commissionPct: '',
  hasSalesProof: false,
};

export const SAMPLE_INPUTS: BusinessInputs = {
  ...EMPTY_INPUTS,
  initialInvestment: '500000',
  fixedCost: '40000',
  variableCost: '120',
  price: '250',
  sales: '600',
};

export const OPTIONAL_DEFAULTS = {
  discountRate: 12,
  loanRate: 12,
  marketingSpend: 0,
  repeatPurchases: 1,
  taxRate: 0,
  growthRate: 0,
  extraVariableCost: 0,
  commissionPct: 0,
} as const;

export type Verdict = 'GO' | 'CAUTION' | 'NO-GO';

export type SensitivityRow = { label: string; profit: number };

export type BusinessResult = {
  initial: number;
  fixed: number;
  marketing: number;
  totalMonthlyCost: number; // fixed + marketing
  baseVariable: number;
  variable: number; // incl. extra per-unit costs and commission
  price: number;
  sales: number;
  horizon: number;
  discountRate: number;
  loanRate: number;
  taxRate: number;
  growthRate: number;
  repeatPurchases: number;
  newCustomers: number;

  contributionMargin: number;
  marginPct: number;
  breakEvenUnits: number; // Infinity if margin <= 0
  breakEvenRevenue: number;
  monthlyRevenue: number;
  monthlyProfit: number; // pre-tax, month 1
  monthlyProfitAfterTax: number;
  paybackMonths: number; // Infinity if never (within 10 years)
  roi: { 12: number; 24: number; 36: number };
  npv: number;
  irrMonthly: number | null;
  irrAnnual: number | null;
  cac: number | null;
  ltv: number;
  ltvCac: number | null;
  ltvCacVerdict: 'Weak' | 'Good' | 'Excellent' | null;
  sensitivity: SensitivityRow[];
  verdict: Verdict;
  verdictReasons: string[];
};

export type ValidationErrors = Partial<Record<keyof BusinessInputs, string>>;

const num = (v: string): number | null => {
  if (v === undefined || v === null || v.trim() === '') return null;
  const n = Number(v.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

export function validateInputs(inputs: BusinessInputs): ValidationErrors {
  const errors: ValidationErrors = {};
  const required: [keyof BusinessInputs, string][] = [
    ['initialInvestment', 'Initial investment'],
    ['fixedCost', 'Fixed cost'],
    ['variableCost', 'Variable cost'],
    ['price', 'Selling price'],
    ['sales', 'Expected sales'],
  ];
  for (const [key, label] of required) {
    const n = num(inputs[key] as string);
    if (n === null) errors[key] = `${label} is required`;
    else if (n < 0) errors[key] = `${label} cannot be negative`;
  }
  const price = num(inputs.price);
  if (price !== null && price <= 0) errors.price = 'Selling price must be more than 0';
  const initial = num(inputs.initialInvestment);
  if (initial !== null && initial <= 0) errors.initialInvestment = 'Initial investment must be more than 0';
  return errors;
}

const monthlyRate = (annualPct: number) => Math.pow(1 + annualPct / 100, 1 / 12) - 1;

/** Pre-tax monthly profit for a given volume, price and per-unit cost. */
const profitAt = (sales: number, price: number, variable: number, monthlyCost: number) =>
  sales * (price - variable) - monthlyCost;

const afterTax = (profit: number, taxRate: number) => (profit > 0 ? profit * (1 - taxRate / 100) : profit);

/** After-tax cash flow for month m (1-based), with sales growing smoothly at growthRate %/year. */
function cashFlows(r: Pick<BusinessResult, 'sales' | 'price' | 'variable' | 'totalMonthlyCost' | 'taxRate' | 'growthRate'>, months: number): number[] {
  const out: number[] = [];
  for (let m = 1; m <= months; m++) {
    const s = r.sales * Math.pow(1 + r.growthRate / 100, (m - 1) / 12);
    out.push(afterTax(profitAt(s, r.price, r.variable, r.totalMonthlyCost), r.taxRate));
  }
  return out;
}

const npvAt = (rate: number, initial: number, flows: number[]) =>
  flows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), -initial);

/** Monthly IRR by bisection; null when NPV never crosses zero in the search range. */
function solveIrr(initial: number, flows: number[]): number | null {
  let lo = -0.99;
  let hi = 5;
  let fLo = npvAt(lo, initial, flows);
  const fHi = npvAt(hi, initial, flows);
  if (!Number.isFinite(fLo) || fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npvAt(mid, initial, flows);
    if (Math.abs(fMid) < 1e-6) return mid;
    if (fLo * fMid < 0) hi = mid;
    else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

function payback(initial: number, flows: number[]): number {
  let cum = 0;
  for (let i = 0; i < flows.length; i++) {
    if (flows[i] > 0 && cum + flows[i] >= initial) return i + (initial - cum) / flows[i];
    cum += flows[i];
  }
  return Infinity;
}

export function calculate(inputs: BusinessInputs): BusinessResult {
  const initial = num(inputs.initialInvestment) ?? 0;
  const fixed = num(inputs.fixedCost) ?? 0;
  const baseVariable = num(inputs.variableCost) ?? 0;
  const price = num(inputs.price) ?? 0;
  const sales = num(inputs.sales) ?? 0;
  const horizon = Number(inputs.horizon) || 36;

  const discountRate = num(inputs.discountRate) ?? OPTIONAL_DEFAULTS.discountRate;
  const loanRate = num(inputs.loanRate) ?? OPTIONAL_DEFAULTS.loanRate;
  const marketing = num(inputs.marketingSpend) ?? OPTIONAL_DEFAULTS.marketingSpend;
  const newCustomers = num(inputs.newCustomers) ?? sales;
  const repeatPurchases = num(inputs.repeatPurchases) ?? OPTIONAL_DEFAULTS.repeatPurchases;
  const taxRate = num(inputs.taxRate) ?? OPTIONAL_DEFAULTS.taxRate;
  const growthRate = num(inputs.growthRate) ?? OPTIONAL_DEFAULTS.growthRate;
  const extraVariable = num(inputs.extraVariableCost) ?? OPTIONAL_DEFAULTS.extraVariableCost;
  const commissionPct = num(inputs.commissionPct) ?? OPTIONAL_DEFAULTS.commissionPct;

  const variable = baseVariable + extraVariable + (price * commissionPct) / 100;
  const totalMonthlyCost = fixed + marketing;

  const contributionMargin = price - variable;
  const marginPct = price > 0 ? (contributionMargin / price) * 100 : 0;
  const breakEvenUnits = contributionMargin > 0 ? totalMonthlyCost / contributionMargin : Infinity;
  const breakEvenRevenue = breakEvenUnits * price;
  const monthlyRevenue = sales * price;
  const monthlyProfit = profitAt(sales, price, variable, totalMonthlyCost);
  const monthlyProfitAfterTax = afterTax(monthlyProfit, taxRate);

  const base = { sales, price, variable, totalMonthlyCost, taxRate, growthRate };
  const flows120 = cashFlows(base, 120);
  const flowsH = flows120.slice(0, horizon);
  const sum = (n: number) => flows120.slice(0, n).reduce((a, b) => a + b, 0);
  const roiFor = (n: number) => (initial > 0 ? ((sum(n) - initial) / initial) * 100 : 0);

  const npv = npvAt(monthlyRate(discountRate), initial, flowsH);
  const irrMonthly = solveIrr(initial, flowsH);
  const irrAnnual = irrMonthly === null ? null : (Math.pow(1 + irrMonthly, 12) - 1) * 100;

  const cac = marketing > 0 && newCustomers > 0 ? marketing / newCustomers : null;
  const ltv = contributionMargin * repeatPurchases;
  const ltvCac = cac ? ltv / cac : null;
  const ltvCacVerdict = ltvCac === null ? null : ltvCac < 3 ? 'Weak' : ltvCac <= 5 ? 'Good' : 'Excellent';

  const p = (s: number, pr: number, v: number) => profitAt(s, pr, v, totalMonthlyCost);
  // Price-linked commission moves with price
  const vAtPrice = (pr: number) => baseVariable + extraVariable + (pr * commissionPct) / 100;
  const sensitivity: SensitivityRow[] = [
    { label: 'Base case', profit: monthlyProfit },
    { label: 'Sales −20%', profit: p(sales * 0.8, price, variable) },
    { label: 'Sales −30%', profit: p(sales * 0.7, price, variable) },
    { label: 'Sales +30%', profit: p(sales * 1.3, price, variable) },
    { label: 'Variable cost +30%', profit: p(sales, price, variable * 1.3) },
    { label: 'Price −20%', profit: p(sales, price * 0.8, vAtPrice(price * 0.8)) },
    { label: 'Worst case (Sales −20%, VC +30%)', profit: p(sales * 0.8, price, variable * 1.3) },
  ];

  const paybackMonths = payback(initial, flows120);

  let verdict: Verdict;
  const verdictReasons: string[] = [];
  if (npv < 0 || monthlyProfit < 0) {
    verdict = 'NO-GO';
    if (monthlyProfit < 0) verdictReasons.push('The business loses money every month at expected sales.');
    if (npv < 0) verdictReasons.push(`NPV over ${horizon} months is negative: it does not earn back the investment at a ${discountRate}% discount rate.`);
  } else {
    if (paybackMonths > 24) verdictReasons.push(`Payback takes ${Number.isFinite(paybackMonths) ? paybackMonths.toFixed(1) + ' months' : 'over 10 years'} (target: under 24).`);
    if (irrAnnual !== null && irrAnnual < loanRate) verdictReasons.push(`IRR (${irrAnnual.toFixed(1)}%) is below the loan rate (${loanRate}%).`);
    if (ltvCac !== null && ltvCac <= 3) verdictReasons.push(`LTV:CAC is ${ltvCac.toFixed(2)} (target: above 3).`);
    verdict = verdictReasons.length ? 'CAUTION' : 'GO';
    if (verdict === 'GO') verdictReasons.push('Positive NPV, payback under 24 months and returns above the loan rate.');
  }

  return {
    initial, fixed, marketing, totalMonthlyCost, baseVariable, variable, price, sales, horizon,
    discountRate, loanRate, taxRate, growthRate, repeatPurchases, newCustomers,
    contributionMargin, marginPct, breakEvenUnits, breakEvenRevenue, monthlyRevenue,
    monthlyProfit, monthlyProfitAfterTax, paybackMonths,
    roi: { 12: roiFor(12), 24: roiFor(24), 36: roiFor(36) },
    npv, irrMonthly, irrAnnual, cac, ltv, ltvCac, ltvCacVerdict, sensitivity, verdict, verdictReasons,
  };
}

/** Monthly EMI for a loan. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

// ---------- Formatting (Indian grouping: 1,00,000) ----------

const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function formatRs(n: number, decimals = false): string {
  if (!Number.isFinite(n)) return '—';
  const s = (decimals ? inr2 : inr0).format(Math.abs(n));
  return `${n < 0 ? '−' : ''}Rs ${s}`;
}

export function formatNum(n: number, decimals = false): string {
  if (!Number.isFinite(n)) return '—';
  return (decimals ? inr2 : inr0).format(n);
}

export function formatPct(n: number | null, digits = 1): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

export function formatMonths(n: number): string {
  if (!Number.isFinite(n)) return 'Never (10+ yrs)';
  return `${n.toFixed(1)} months`;
}

/** Compact Rs for chart axes: 1.2L, 3.4Cr, 45K. */
export function compactRs(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e7) return `${sign}${(a / 1e7).toFixed(1)}Cr`;
  if (a >= 1e5) return `${sign}${(a / 1e5).toFixed(1)}L`;
  if (a >= 1e3) return `${sign}${(a / 1e3).toFixed(0)}K`;
  return `${sign}${a.toFixed(0)}`;
}
