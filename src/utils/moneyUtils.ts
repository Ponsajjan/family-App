/**
 * Calculations for the Money Lab app: budgets, growth of savings, loans and paying off debt.
 * All money is in rupees. Everything here is pure and easy to test.
 */

// ───────────────────────── Formatting ─────────────────────────

export const inr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;

/** Compact Indian style: ₹950, ₹12K, ₹4.5 L, ₹1.2 Cr. */
export function inrShort(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  const fmt = (v: number) => (v >= 100 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, ''));
  if (a >= 1e7) return `${sign}₹${fmt(a / 1e7)} Cr`;
  if (a >= 1e5) return `${sign}₹${fmt(a / 1e5)} L`;
  if (a >= 1e3) return `${sign}₹${fmt(a / 1e3)}K`;
  return `${sign}₹${Math.round(a)}`;
}

export function duration(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  if (!y) return `${m} ${m === 1 ? 'month' : 'months'}`;
  return `${y} ${y === 1 ? 'year' : 'years'}${m ? ` ${m} ${m === 1 ? 'month' : 'months'}` : ''}`;
}

/** The validated categorical palette, in its fixed order (shared with Time Budget). */
export const PALETTE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const;

// ───────────────────────── Budget ─────────────────────────

export type Bucket = 'needs' | 'wants' | 'debt' | 'savings';

export type BudgetCategory = { id: string; name: string; hint: string; bucket: Bucket; color: string };

export const BUDGET_CATEGORIES: BudgetCategory[] = [
  { id: 'home', name: 'Home', hint: 'Rent, maintenance, home loan EMI', bucket: 'needs', color: PALETTE[0] },
  { id: 'food', name: 'Food & groceries', hint: 'Groceries, milk, vegetables', bucket: 'needs', color: PALETTE[1] },
  { id: 'bills', name: 'Bills & transport', hint: 'Electricity, phone, internet, fuel, fares', bucket: 'needs', color: PALETTE[2] },
  { id: 'health', name: 'Health, insurance & school', hint: 'Medicines, premiums, school fees', bucket: 'needs', color: PALETTE[3] },
  { id: 'emi', name: 'Loan EMIs & card bills', hint: 'Personal, vehicle and other loans, credit cards', bucket: 'debt', color: PALETTE[4] },
  { id: 'fun', name: 'Shopping & fun', hint: 'Clothes, gadgets, outings, hobbies', bucket: 'wants', color: PALETTE[5] },
  { id: 'eatout', name: 'Eating out & subscriptions', hint: 'Restaurants, delivery, OTT, apps', bucket: 'wants', color: PALETTE[6] },
  { id: 'invest', name: 'Savings & investments', hint: 'SIP, RD, PPF, emergency fund', bucket: 'savings', color: PALETTE[7] },
];

export const BUCKET_LABEL: Record<Bucket, string> = { needs: 'Needs', wants: 'Wants', debt: 'Debt payments', savings: 'Savings' };

export type BudgetRule = {
  id: string;
  name: string;
  by: string;
  idea: string;
  targets: { label: string; buckets: Bucket[]; pct: number; atMost?: boolean }[];
};

export const BUDGET_RULES: BudgetRule[] = [
  {
    id: '50-30-20', name: '50/30/20', by: 'Elizabeth Warren and Amelia Warren Tyagi, All Your Worth (2005)',
    idea: 'Half of take-home pay for needs (including minimum loan payments), 30% for wants, 20% for savings and extra debt payments.',
    targets: [
      { label: 'Needs + EMIs', buckets: ['needs', 'debt'], pct: 50, atMost: true },
      { label: 'Wants', buckets: ['wants'], pct: 30, atMost: true },
      { label: 'Savings', buckets: ['savings'], pct: 20 },
    ],
  },
  {
    id: '70-20-10', name: '70/20/10', by: 'Popular rule of thumb',
    idea: '70% to live on, 20% to save and invest, 10% to pay off debt or give away.',
    targets: [
      { label: 'Living costs', buckets: ['needs', 'wants'], pct: 70, atMost: true },
      { label: 'Savings', buckets: ['savings'], pct: 20 },
      { label: 'Debt or giving', buckets: ['debt'], pct: 10, atMost: true },
    ],
  },
  {
    id: '80-20', name: 'Pay yourself first', by: 'George S. Clason, The Richest Man in Babylon (1926), and later writers',
    idea: 'Move at least 20% into savings the day you are paid, then spend the rest freely. Clason’s original was 10%.',
    targets: [
      { label: 'Saved first', buckets: ['savings'], pct: 20 },
      { label: 'Everything else', buckets: ['needs', 'wants', 'debt'], pct: 80, atMost: true },
    ],
  },
];

export type Budget = { income: number; amounts: Record<string, number>; rule: string };

export const DEFAULT_BUDGET: Budget = {
  income: 60000,
  amounts: { home: 15000, food: 9000, bills: 5000, health: 3000, emi: 6000, fun: 5000, eatout: 4000, invest: 8000 },
  rule: '50-30-20',
};

export const spent = (b: Budget) => BUDGET_CATEGORIES.reduce((t, c) => t + Math.max(0, b.amounts[c.id] || 0), 0);

export const bucketTotal = (b: Budget, buckets: Bucket[]) =>
  BUDGET_CATEGORIES.filter(c => buckets.includes(c.bucket)).reduce((t, c) => t + Math.max(0, b.amounts[c.id] || 0), 0);

/**
 * One box per 1% of income, coloured by category (largest-remainder rounding).
 * `null` is money not yet planned for anything. Boxes past 100 mean spending above income.
 */
export function budgetBoxes(b: Budget): (string | null)[] {
  if (b.income <= 0) return [];
  const raw = BUDGET_CATEGORIES.map(c => ({ id: c.id, v: (Math.max(0, b.amounts[c.id] || 0) / b.income) * 100 }));
  const total = Math.min(200, Math.round(raw.reduce((t, r) => t + r.v, 0)));
  const floors = raw.map(r => ({ ...r, n: Math.floor(r.v), rem: r.v - Math.floor(r.v) }));
  let short = total - floors.reduce((t, r) => t + r.n, 0);
  for (const r of [...floors].sort((a, z) => z.rem - a.rem)) { if (short <= 0) break; r.n++; short--; }
  const out: (string | null)[] = floors.flatMap(r => Array(Math.max(0, r.n)).fill(r.id)).slice(0, 200);
  while (out.length < 100) out.push(null);
  return out;
}

// ───────────────────────── Growth (SIP / lump sum) ─────────────────────────

export type GrowthInput = {
  lumpsum: number;
  monthly: number;
  /** Yearly increase in the monthly amount, %. */
  stepUp: number;
  /** Expected yearly return, %. */
  rate: number;
  years: number;
  /** Yearly inflation, %. */
  inflation: number;
  /** Start investing this many years later (cost of waiting). */
  delay?: number;
};

export type GrowthPoint = { year: number; invested: number; value: number; real: number };

/** Year-by-year growth with monthly contributions at the start of each month. */
export function growth(i: GrowthInput): GrowthPoint[] {
  const r = Math.pow(1 + i.rate / 100, 1 / 12) - 1;
  const delay = Math.max(0, Math.min(i.years, i.delay ?? 0));
  let value = 0, invested = 0, monthly = i.monthly;
  const points: GrowthPoint[] = [{ year: 0, invested: 0, value: 0, real: 0 }];
  for (let y = 1; y <= i.years; y++) {
    const active = y > delay;
    if (active && y === delay + 1) { value += i.lumpsum; invested += i.lumpsum; }
    for (let m = 0; m < 12; m++) {
      if (active) { value += monthly; invested += monthly; }
      value *= 1 + r;
    }
    if (active) monthly *= 1 + i.stepUp / 100;
    points.push({ year: y, invested, value, real: value / Math.pow(1 + i.inflation / 100, y) });
  }
  if (delay === 0 && i.lumpsum) { points[0] = { year: 0, invested: i.lumpsum, value: i.lumpsum, real: i.lumpsum }; }
  return points;
}

export const rule72 = (rate: number) => (rate > 0 ? 72 / rate : Infinity);
export const doublingYears = (rate: number) => (rate > 0 ? Math.log(2) / Math.log(1 + rate / 100) : Infinity);

/** Months until a corpus reaches a target, with monthly saving and a yearly (real) return. null if never within 100 years. */
export function monthsToTarget(start: number, monthly: number, rate: number, target: number): number | null {
  if (start >= target) return 0;
  const r = Math.pow(1 + rate / 100, 1 / 12) - 1;
  let v = start;
  for (let m = 1; m <= 1200; m++) {
    v = (v + monthly) * (1 + r);
    if (v >= target) return m;
  }
  return null;
}

/** Share of equity by age for the "100 minus age" family of rules, clamped to 0–100. */
export const equityShare = (age: number, base: number) => Math.max(0, Math.min(100, base - age));

// ───────────────────────── Loans ─────────────────────────

export function emi(principal: number, rate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = rate / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

/** Pays a loan with its EMI plus an optional extra each month. */
export function amortise(principal: number, rate: number, months: number, extra = 0) {
  const pay = emi(principal, rate, months);
  const r = rate / 12 / 100;
  let b = principal, interest = 0, m = 0;
  const yearly: number[] = [principal];
  while (b > 0.5 && m < 1200) {
    const i = b * r;
    interest += i;
    b = b + i - Math.min(b + i, pay + extra);
    m++;
    if (m % 12 === 0) yearly.push(Math.max(0, b));
  }
  if (m % 12 !== 0) yearly.push(0);
  return { emi: pay, months: m, interest, total: principal + interest, yearly };
}

// ───────────────────────── Paying off debts ─────────────────────────

export type Debt = { id: string; name: string; balance: number; rate: number; min: number };

export type Strategy = 'avalanche' | 'snowball' | 'minimum';

export type PayoffResult = {
  /** Months to clear everything; null if it is never cleared within 50 years. */
  months: number | null;
  interest: number;
  /** When each debt is cleared. */
  order: { id: string; month: number }[];
  /** Total balance at the end of each month, starting with today. */
  balances: number[];
};

const MAX_MONTHS = 600;

/**
 * Simulates paying debts month by month.
 * Avalanche and snowball use a fixed monthly budget (all minimums + extra) and roll freed-up
 * payments onto the next target. Minimum pays only each debt’s own minimum.
 */
export function payoff(debts: Debt[], extra: number, strategy: Strategy): PayoffResult {
  const ds = debts.filter(d => d.balance > 0).map(d => ({ ...d, b: d.balance }));
  const budget = ds.reduce((t, d) => t + d.min, 0) + (strategy === 'minimum' ? 0 : Math.max(0, extra));
  const balances = [ds.reduce((t, d) => t + d.b, 0)];
  const order: { id: string; month: number }[] = [];
  let interest = 0, month = 0;

  while (ds.some(d => d.b > 0.5) && month < MAX_MONTHS) {
    month++;
    for (const d of ds) {
      if (d.b <= 0.5) continue;
      const i = d.b * (d.rate / 12 / 100);
      d.b += i; interest += i;
    }
    let left = budget;
    for (const d of ds) {
      if (d.b <= 0.5) continue;
      const p = Math.min(d.b, d.min);
      d.b -= p; left -= p;
    }
    if (strategy !== 'minimum') {
      const targets = ds.filter(d => d.b > 0.5).sort((a, z) => strategy === 'avalanche'
        ? z.rate - a.rate || a.b - z.b
        : a.b - z.b || z.rate - a.rate);
      for (const d of targets) {
        if (left <= 0) break;
        const p = Math.min(d.b, left);
        d.b -= p; left -= p;
      }
    }
    for (const d of ds) {
      if (d.b <= 0.5 && !order.some(o => o.id === d.id)) { d.b = 0; order.push({ id: d.id, month }); }
    }
    balances.push(ds.reduce((t, d) => t + Math.max(0, d.b), 0));
  }
  const done = ds.every(d => d.b <= 0.5);
  return { months: done ? month : null, interest, order, balances };
}

/** Months and interest when paying only a credit card’s minimum due (a % of the balance, with a floor). */
export function minimumDueTrap(balance: number, monthlyRate = 3.5, minPct = 5, floor = 200) {
  let b = balance, interest = 0, m = 0, paid = 0;
  while (b > 0.5 && m < 1200) {
    const i = b * (monthlyRate / 100);
    b += i; interest += i;
    const p = Math.min(b, Math.max(floor, b * (minPct / 100)));
    b -= p; paid += p; m++;
  }
  return { months: m, interest, paid };
}

export const DEFAULT_DEBTS: Debt[] = [
  { id: 'd1', name: 'Credit card', balance: 60000, rate: 42, min: 3000 },
  { id: 'd2', name: 'Personal loan', balance: 150000, rate: 14, min: 5000 },
  { id: 'd3', name: 'Bike loan', balance: 40000, rate: 10, min: 2000 },
];
