// Calculations for the Time Budget app. Times are in hours (decimals), ages in years.

export type CategoryId = 'sleep' | 'work' | 'travel' | 'meals' | 'chores' | 'care' | 'screen' | 'exercise';

export type Category = { id: CategoryId; name: string; hint: string; color: string };

/**
 * Fixed order = fixed colour slot (validated categorical palette, light mode).
 * The lighter fills are under 3:1 against the page, so every chart also has a named legend.
 */
export const CATEGORIES: Category[] = [
  { id: 'sleep', name: 'Sleep', hint: 'Night sleep and naps', color: '#257de0' },
  { id: 'work', name: 'Work / study', hint: 'Job, business, classes, homework', color: '#f47230' },
  { id: 'travel', name: 'Travel', hint: 'Commute, school runs, traffic', color: '#00b894' },
  { id: 'meals', name: 'Eating', hint: 'Meals and tea breaks', color: '#f2a600' },
  { id: 'chores', name: 'Chores & errands', hint: 'Cooking, cleaning, shopping, bills', color: '#ee7fac' },
  { id: 'care', name: 'Personal care', hint: 'Bathing, getting ready, prayer', color: '#008a17' },
  { id: 'screen', name: 'Passive screen time', hint: 'Scrolling, TV you didn’t plan to watch', color: '#6a4ce2' },
  { id: 'exercise', name: 'Exercise', hint: 'Walks, gym, sport, yoga', color: '#ec4647' },
];

export type Hours = Record<CategoryId, number>;

export type Profile = {
  weekday: Hours;
  weekend: Hours;
  workDays: number;          // days per week that follow the weekday pattern (0–7)
  birthDate: string;         // yyyy-mm-dd, '' = not set
  lifeExpectancy: number;    // years
  retireAge: number;         // work and work travel stop after this age
};

export const DEFAULT_PROFILE: Profile = {
  weekday: { sleep: 7.5, work: 8, travel: 1.5, meals: 1.25, chores: 1, care: 1, screen: 1.5, exercise: 0.5 },
  weekend: { sleep: 8.5, work: 0, travel: 0.5, meals: 2, chores: 3, care: 1, screen: 3, exercise: 1 },
  workDays: 5,
  birthDate: '',
  lifeExpectancy: 72,
  retireAge: 60,
};

export const sumHours = (h: Hours) => CATEGORIES.reduce((t, c) => t + (h[c.id] || 0), 0);
export const freeHours = (h: Hours) => Math.max(0, 24 - sumHours(h));

/** 7.5 → "7h 30m", 0.25 → "15m", 3 → "3h". */
export function formatHours(h: number): string {
  const mins = Math.round(h * 60);
  const hh = Math.floor(mins / 60), mm = mins % 60;
  if (!hh) return `${mm}m`;
  return mm ? `${hh}h ${mm}m` : `${hh}h`;
}

/** Big durations: "3.4 years", "11 days", "6 hours". */
export function formatSpan(hours: number): string {
  const days = hours / 24;
  if (days >= 365) return `${(days / 365.25).toFixed(1)} years`;
  if (days >= 1) return `${Math.round(days)} days`;
  return `${Math.round(hours)} hours`;
}

/**
 * Turn hours per category into `slots` equal boxes (96 = 15-minute boxes for a day).
 * Largest-remainder rounding keeps the total exact; whatever is left is free time (null).
 */
export function toBoxes(h: Hours, slots: number): (CategoryId | null)[] {
  const per = slots / 24;
  const raw = CATEGORIES.map(c => ({ id: c.id, v: Math.max(0, h[c.id] || 0) * per }));
  const used = Math.min(slots, Math.round(raw.reduce((t, r) => t + r.v, 0)));
  const counts = raw.map(r => ({ id: r.id, n: Math.floor(r.v), rem: r.v - Math.floor(r.v) }));
  let left = used - counts.reduce((t, c) => t + c.n, 0);
  for (const c of [...counts].sort((a, b) => b.rem - a.rem)) {
    if (left <= 0) break;
    c.n++; left--;
  }
  // If the day is over-booked, trim from the end of the list so it still fits.
  let total = counts.reduce((t, c) => t + c.n, 0);
  for (let i = counts.length - 1; total > slots && i >= 0; i--) {
    const cut = Math.min(counts[i].n, total - slots);
    counts[i].n -= cut; total -= cut;
  }
  const out: (CategoryId | null)[] = [];
  for (const c of counts) for (let k = 0; k < c.n; k++) out.push(c.id);
  while (out.length < slots) out.push(null);
  return out;
}

/** Hours per category in an average week. */
export function weekTotals(p: Profile): Hours {
  const days = Math.min(7, Math.max(0, p.workDays));
  const out = {} as Hours;
  for (const c of CATEGORIES) out[c.id] = p.weekday[c.id] * days + p.weekend[c.id] * (7 - days);
  return out;
}

export function weekFree(p: Profile): number {
  const days = Math.min(7, Math.max(0, p.workDays));
  return freeHours(p.weekday) * days + freeHours(p.weekend) * (7 - days);
}

// ---------- Life ----------

export function ageOn(birthDate: string, today = new Date()): number | null {
  if (!birthDate) return null;
  const b = new Date(birthDate + 'T00:00:00');
  if (Number.isNaN(b.getTime()) || b > today) return null;
  return (today.getTime() - b.getTime()) / (365.25 * 86400000);
}

export type LifeSplit = { id: CategoryId | 'free'; years: number }[];

/**
 * How the rest of a life would be spent if today's habits continue.
 * Until retirement the week is as entered; after it, work and travel hours become free time.
 */
export function remainingLife(p: Profile, age: number): { yearsLeft: number; split: LifeSplit } {
  const yearsLeft = Math.max(0, p.lifeExpectancy - age);
  const workingYears = Math.max(0, Math.min(p.retireAge, p.lifeExpectancy) - age);
  const retiredYears = yearsLeft - workingYears;
  const wk = weekTotals(p);
  const free = weekFree(p);
  const share = (hoursPerWeek: number) => hoursPerWeek / 168;
  const split: LifeSplit = CATEGORIES.map(c => {
    const working = share(wk[c.id]) * workingYears;
    const retired = (c.id === 'work' || c.id === 'travel') ? 0 : share(wk[c.id]) * retiredYears;
    return { id: c.id, years: working + retired };
  });
  const retiredFree = share(free + wk.work + wk.travel) * retiredYears;
  split.push({ id: 'free', years: share(free) * workingYears + retiredFree });
  return { yearsLeft, split };
}

// ---------- Tools ----------

/** Sleep-cycle planner: ~90-minute cycles plus time to fall asleep. Returns minutes since midnight. */
export const CYCLE_MIN = 90;
export const FALL_ASLEEP_MIN = 15;

export function bedtimesFor(wakeMinutes: number, cycles: number[] = [6, 5, 4]): { cycles: number; at: number }[] {
  return cycles.map(n => ({ cycles: n, at: mod(wakeMinutes - n * CYCLE_MIN - FALL_ASLEEP_MIN, 1440) }));
}

export function wakeTimesFor(bedMinutes: number, cycles: number[] = [4, 5, 6]): { cycles: number; at: number }[] {
  return cycles.map(n => ({ cycles: n, at: mod(bedMinutes + FALL_ASLEEP_MIN + n * CYCLE_MIN, 1440) }));
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

export function minutesToClock(m: number): string {
  const h = Math.floor(m / 60), mm = m % 60;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${ampm}`;
}

export const clockToMinutes = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

export const WEEKS_PER_MONTH = 52 / 12;

/**
 * "Real hourly wage" (from the book Your Money or Your Life): money the job really leaves you,
 * divided by every hour the job really takes.
 */
export function realWage(input: {
  pay: number; workHoursWeek: number; travelHoursWeek: number; extraHoursWeek: number; jobCostsMonth: number;
}) {
  const officialHours = input.workHoursWeek * WEEKS_PER_MONTH;
  const allHours = (input.workHoursWeek + input.travelHoursWeek + input.extraHoursWeek) * WEEKS_PER_MONTH;
  const official = officialHours > 0 ? input.pay / officialHours : 0;
  const real = allHours > 0 ? (input.pay - input.jobCostsMonth) / allHours : 0;
  return { official, real, allHours, officialHours };
}

export const inr = (n: number) =>
  `₹${Math.round(n).toLocaleString('en-IN')}`;
