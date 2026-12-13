// Shared-expense helpers for the Split Bills app.
// All money is kept in paise (whole numbers) so splits never drift by fractions.

export type Person = { id: string; name: string };

/** How much one person put towards an expense, in paise. */
export type Contribution = { id: string; amount: number };

export type Expense = {
  kind: 'expense';
  id: string;
  title: string;
  amount: number;        // paise
  paidBy: string;        // person id (the first payer when several people paid)
  /** Set only when two or more people paid together; amounts add up to `amount`. */
  payers?: Contribution[];
  splitWith: string[];   // person ids sharing the cost equally
  date: string;          // ISO
};

/** Money handed from one person to another to settle up. */
export type Payment = {
  kind: 'payment';
  id: string;
  from: string;
  to: string;
  amount: number;        // paise
  date: string;
};

export type Entry = Expense | Payment;

export type Group = {
  id: string;
  name: string;
  people: Person[];
  entries: Entry[];      // newest first
  createdAt: string;
};

export type Transfer = { from: string; to: string; amount: number };

export const newId = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Who paid what for an expense. Older saved expenses only have a single `paidBy`. */
export function payersOf(e: Expense): Contribution[] {
  return e.payers?.length ? e.payers : [{ id: e.paidBy, amount: e.amount }];
}

/** Split `amount` paise between `ids` as equally as possible; leftover paise go to the first few. */
export function equalShares(amount: number, ids: string[]): Map<string, number> {
  const shares = new Map<string, number>();
  if (!ids.length) return shares;
  const base = Math.floor(amount / ids.length);
  let extra = amount - base * ids.length;
  for (const id of ids) {
    shares.set(id, base + (extra > 0 ? 1 : 0));
    if (extra > 0) extra--;
  }
  return shares;
}

/**
 * What one expense does to each person's balance, in paise: what they paid minus their share.
 * Positive = they get money back for it; negative = they owe for it. Only people involved appear.
 */
export function expenseEffect(amount: number, payers: Contribution[], splitWith: string[]): Map<string, number> {
  const out = new Map<string, number>();
  const add = (id: string, v: number) => out.set(id, (out.get(id) ?? 0) + v);
  for (const p of payers) add(p.id, p.amount);
  for (const [id, share] of equalShares(amount, splitWith)) add(id, -share);
  return out;
}

/** "Rs 400" when every share is equal, "Rs 333.33–Rs 333.34" when rounding makes them differ by a paisa. */
export function shareText(amount: number, count: number): string {
  if (count <= 0) return formatMoney(0);
  const low = Math.floor(amount / count);
  return amount % count === 0 ? formatMoney(low) : `${formatMoney(low)}–${formatMoney(low + 1)}`;
}

/**
 * Net balance per person in paise.
 * Positive = others owe them (they get money back). Negative = they owe.
 */
export function balances(group: Group): Map<string, number> {
  const bal = new Map<string, number>(group.people.map(p => [p.id, 0]));
  const add = (id: string, v: number) => bal.set(id, (bal.get(id) ?? 0) + v);
  for (const e of group.entries) {
    if (e.kind === 'expense') {
      for (const [id, v] of expenseEffect(e.amount, payersOf(e), e.splitWith)) add(id, v);
    } else {
      add(e.from, e.amount);
      add(e.to, -e.amount);
    }
  }
  return bal;
}

/** Fewest simple payments that settle everyone: biggest debtor pays biggest creditor, repeat. */
export function settleUp(bal: Map<string, number>): Transfer[] {
  const owes = [...bal].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const gets = [...bal].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  const out: Transfer[] = [];
  while (owes.length && gets.length) {
    owes.sort((a, b) => b.v - a.v);
    gets.sort((a, b) => b.v - a.v);
    const d = owes[0], c = gets[0];
    const amt = Math.min(d.v, c.v);
    out.push({ from: d.id, to: c.id, amount: amt });
    d.v -= amt;
    c.v -= amt;
    if (d.v === 0) owes.shift();
    if (c.v === 0) gets.shift();
  }
  return out;
}

/** Total spent on expenses (payments between people are not spending). */
export function totalSpent(group: Group): number {
  return group.entries.reduce((s, e) => s + (e.kind === 'expense' ? e.amount : 0), 0);
}

/** True if the person appears in any expense or payment, so removing them would break the maths. */
export function personIsUsed(group: Group, id: string): boolean {
  return group.entries.some(e =>
    e.kind === 'expense' ? payersOf(e).some(p => p.id === id) || e.splitWith.includes(id) : e.from === id || e.to === id);
}

const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Paise → "Rs 1,234" or "Rs 1,234.50". */
export function formatMoney(paise: number): string {
  const rupees = Math.abs(paise) / 100;
  const s = paise % 100 === 0 ? inr.format(rupees) : inr2.format(rupees);
  return `${paise < 0 ? '−' : ''}Rs ${s}`;
}

/** "250.5" → 25050 paise, "" → 0; null if not a valid amount of zero or more. */
export function parseMoneyOrZero(input: string): number | null {
  if (!input.trim()) return 0;
  const n = Number(input.replace(/,/g, '').trim());
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** "250.5" → 25050 paise; null if not a positive amount. */
export function parseMoney(input: string): number | null {
  const n = Number(input.replace(/,/g, '').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}
