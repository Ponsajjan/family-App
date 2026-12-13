// Data model and helpers for the Work Planner app.
// One task list; every technique is a different way of sorting, choosing or working through it.

export type Status = 'todo' | 'doing' | 'done';
export type MoSCoW = 'must' | 'should' | 'could' | 'wont';
export type Size = 'big' | 'medium' | 'small';
export type Level = 'high' | 'low';

export type Task = {
  id: string;
  title: string;
  status: Status;
  createdAt: string;
  doneAt?: string;
  /** Passed through the two-minute triage. */
  clarified?: boolean;
  /** Waiting on someone else (GTD "delegate"). */
  waitingOn?: string;
  urgent?: boolean;
  important?: boolean;
  moscow?: MoSCoW;
  impact?: Level;
  effort?: Level;
  /** Picked for today (1-3-5, Ivy Lee and time blocking all use this). */
  today?: boolean;
  size?: Size;
  /** Ivy Lee order among today's tasks (lower = earlier). */
  rank?: number;
  /** Time block: "HH:MM" start and length in minutes. */
  start?: string;
  minutes?: number;
  /** Focus sessions completed on this task. */
  sessions?: number;
};

export type KaizenEntry = { date: string; text: string };
export type Planner = { tasks: Task[]; kaizen: KaizenEntry[]; reviewChecks: number[]; reviewWeek: string };

export const EMPTY_PLANNER: Planner = { tasks: [], kaizen: [], reviewChecks: [], reviewWeek: '' };

export const newId = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const isOpen = (t: Task) => t.status !== 'done';

/** Local date as yyyy-mm-dd. */
export function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Monday of the week, as yyyy-mm-dd (used to reset the weekly review). */
export function weekKey(d = new Date()): string {
  const m = new Date(d);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayKey(m);
}

/** Days in a row, ending today or yesterday, that have a Kaizen entry. */
export function kaizenStreak(entries: KaizenEntry[], today = new Date()): number {
  const days = new Set(entries.map(e => e.date));
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- Prioritising ----------

export const EISENHOWER = [
  { key: 'do', urgent: true, important: true, title: 'Do first', hint: 'Urgent and important: crises, deadlines' },
  { key: 'schedule', urgent: false, important: true, title: 'Schedule', hint: 'Important, not urgent: planning, growth, health' },
  { key: 'delegate', urgent: true, important: false, title: 'Delegate', hint: 'Urgent, not important: interruptions, some calls' },
  { key: 'drop', urgent: false, important: false, title: 'Drop', hint: 'Neither: time-wasters, busywork' },
] as const;

export const MOSCOW: { id: MoSCoW; title: string; hint: string }[] = [
  { id: 'must', title: 'Must', hint: 'Without it, the work fails' },
  { id: 'should', title: 'Should', hint: 'Important, but there is a workaround' },
  { id: 'could', title: 'Could', hint: 'Nice to have if time allows' },
  { id: 'wont', title: 'Won’t (this time)', hint: 'Agreed to leave out for now' },
];

export const IMPACT_EFFORT = [
  { key: 'quick', impact: 'high', effort: 'low', title: 'Quick wins', hint: 'High impact, low effort: do these first' },
  { key: 'major', impact: 'high', effort: 'high', title: 'Big projects', hint: 'High impact, high effort: plan them' },
  { key: 'fill', impact: 'low', effort: 'low', title: 'Fill-ins', hint: 'Low impact, low effort: spare moments' },
  { key: 'thankless', impact: 'low', effort: 'high', title: 'Money pits', hint: 'Low impact, high effort: avoid' },
] as const;

// ---------- Today ----------

export const SIZE_LIMITS: Record<Size, number> = { big: 1, medium: 3, small: 5 };
export const SIZE_LABEL: Record<Size, string> = { big: 'Big', medium: 'Medium', small: 'Small' };
export const IVY_LEE_MAX = 6;

/** Today's tasks in Ivy Lee order (ranked first, then the rest by when they were added). */
export function todayOrdered(tasks: Task[]): Task[] {
  return tasks
    .filter(t => t.today)
    .sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.createdAt.localeCompare(b.createdAt));
}

export const toMinutes = (hhmm?: string) => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

export const clock = (mins: number) => {
  const m = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** Pairs of task ids whose time blocks overlap. */
export function overlaps(tasks: Task[]): Set<string> {
  const blocks = tasks
    .map(t => ({ id: t.id, s: toMinutes(t.start), len: t.minutes ?? 0 }))
    .filter((b): b is { id: string; s: number; len: number } => b.s !== null && b.len > 0)
    .sort((a, b) => a.s - b.s);
  const out = new Set<string>();
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length && blocks[j].s < blocks[i].s + blocks[i].len; j++) {
      out.add(blocks[i].id); out.add(blocks[j].id);
    }
  }
  return out;
}

// ---------- Focus timer ----------

export type TimerMode = 'pomodoro' | '5217' | 'ultradian' | 'flowtime';
export type Phase = 'work' | 'break' | 'long';

export const TIMER_MODES: { id: TimerMode; name: string; work: number; brk: number; long?: number; every?: number; blurb: string }[] = [
  { id: 'pomodoro', name: 'Pomodoro', work: 25, brk: 5, long: 15, every: 4, blurb: '25 minutes of focus, 5 minutes off. A longer 15-minute break after every 4.' },
  { id: '5217', name: '52 / 17', work: 52, brk: 17, blurb: '52 minutes on, 17 off: the rhythm of the most productive workers in a DeskTime study.' },
  { id: 'ultradian', name: '90-minute deep work', work: 90, brk: 20, blurb: 'One long block matched to the body’s ~90-minute energy cycle, then a 20-minute rest.' },
  { id: 'flowtime', name: 'Flowtime', work: 0, brk: 0, blurb: 'No fixed length: work until your focus fades, then rest for about a fifth of that time.' },
];

export type TimerState = {
  mode: TimerMode;
  phase: Phase;
  /** When the running period ends (countdown) or started (flowtime work). Null when paused/idle. */
  at: number | null;
  /** Milliseconds left (countdown) or elapsed (flowtime) while paused. */
  held: number;
  /** Focus periods finished in this round (for the Pomodoro long break). */
  round: number;
  taskId: string | null;
  /** Full length of the current countdown, in ms (0 for Flowtime focus, which counts up). */
  full?: number;
};

export const NEW_TIMER: TimerState = { mode: 'pomodoro', phase: 'work', at: null, held: 25 * 60000, round: 0, taskId: null, full: 25 * 60000 };

export function periodMs(mode: TimerMode, phase: Phase): number {
  const m = TIMER_MODES.find(x => x.id === mode)!;
  if (mode === 'flowtime') return 0;
  return (phase === 'work' ? m.work : phase === 'long' ? (m.long ?? m.brk) : m.brk) * 60000;
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};

// ---------- Improve ----------

export const WEEKLY_REVIEW = [
  'Collect loose notes, receipts and messages into your task list',
  'Empty your inbox: run each new item through the two-minute rule',
  'Look back at last week’s calendar for anything still to follow up',
  'Look ahead at the next two weeks’ calendar and prepare',
  'Check “waiting on” items and nudge people if needed',
  'Review every open task: still needed? still the right priority?',
  'Pick next week’s big rocks: the 1–3 things that matter most',
  'Write one Kaizen improvement for how you will work next week',
];

export const SMART = [
  { key: 's', letter: 'S', name: 'Specific', q: 'Does it say exactly what will be done?' },
  { key: 'm', letter: 'M', name: 'Measurable', q: 'Is there a number or clear finish line?' },
  { key: 'a', letter: 'A', name: 'Achievable', q: 'Is it realistic with your time and resources?' },
  { key: 'r', letter: 'R', name: 'Relevant', q: 'Does it matter for a bigger goal of yours?' },
  { key: 't', letter: 'T', name: 'Time-bound', q: 'Is there a deadline?' },
] as const;

// ---------- Guide ----------

export type Section = 'tasks' | 'prioritise' | 'today' | 'focus' | 'improve' | 'guide';

export type Technique = {
  id: string;
  name: string;
  origin: string;
  idea: string;
  how: string[];
  bestFor: string;
  /** Where to try it in the app, if it has a tool. */
  section?: Section;
};

export const TECHNIQUES: Technique[] = [
  {
    id: 'gtd', name: 'Getting Things Done (GTD)', origin: 'David Allen, 2001', section: 'tasks',
    idea: 'Your head is for having ideas, not holding them. Capture everything in one trusted list, then decide what each item needs.',
    how: ['Capture every task, idea and promise in one place', 'Clarify each item: what is the next physical action?', 'Organise it: do, schedule, delegate or drop', 'Review the whole system every week', 'Engage: pick what to do based on time, energy and priority'],
    bestFor: 'Busy people with many small commitments who feel overloaded.',
  },
  {
    id: 'two-minute', name: 'Two-minute rule', origin: 'From GTD (David Allen)', section: 'tasks',
    idea: 'If something takes less than two minutes, doing it now is faster than writing it down and coming back to it.',
    how: ['When a new task arrives, estimate how long it takes', 'Under two minutes: do it immediately', 'Longer: schedule it, delegate it, or drop it'],
    bestFor: 'Stopping small jobs (replies, quick fixes, filing) from piling up.',
  },
  {
    id: 'eisenhower', name: 'Eisenhower matrix', origin: 'Dwight D. Eisenhower; popularised by Stephen Covey', section: 'prioritise',
    idea: '“What is important is seldom urgent, and what is urgent is seldom important.” Sort tasks by both.',
    how: ['Mark each task urgent or not, important or not', 'Urgent + important: do it now', 'Important only: schedule it (this is where real progress lives)', 'Urgent only: delegate it', 'Neither: drop it'],
    bestFor: 'Days that feel busy but unproductive; separating firefighting from real work.',
  },
  {
    id: 'moscow', name: 'MoSCoW prioritisation', origin: 'Dai Clegg, Oracle, 1994', section: 'prioritise',
    idea: 'Agree up front what must, should, could and won’t be done, so scope can shrink without losing what matters.',
    how: ['Must: the work fails without it', 'Should: important but has a workaround', 'Could: nice to have', 'Won’t: explicitly out for now'],
    bestFor: 'Projects with a fixed deadline, or deciding scope with a team or client.',
  },
  {
    id: 'pareto', name: 'Pareto principle (80/20) and impact / effort', origin: 'Vilfredo Pareto; Joseph Juran', section: 'prioritise',
    idea: 'A small share of tasks usually produces most of the results. Find them by comparing impact against effort.',
    how: ['Rate each task’s impact and effort as high or low', 'Do the quick wins (high impact, low effort) first', 'Plan the big projects', 'Fit in the fill-ins; avoid the money pits'],
    bestFor: 'Long to-do lists where everything feels equally important.',
  },
  {
    id: 'big-rocks', name: 'Big rocks first', origin: 'Stephen Covey, First Things First (1994)',
    idea: 'Fill a jar with sand first and the big rocks won’t fit. Put the rocks in first and the sand fills the gaps.',
    how: ['Name the 1–3 most important things this week', 'Block time for them before anything else', 'Let small tasks fill the remaining time'],
    bestFor: 'Making sure important but non-urgent goals actually get time.',
  },
  {
    id: 'one-three-five', name: '1-3-5 rule', origin: 'Alex Cavoulacos, The Muse', section: 'today',
    idea: 'A realistic day holds one big thing, three medium things and five small things.',
    how: ['Each evening or morning, pick 1 big, 3 medium and 5 small tasks', 'Do nothing else unless all nine are done', 'Leave the rest for another day without guilt'],
    bestFor: 'People who overfill their day and end it feeling behind.',
  },
  {
    id: 'ivy-lee', name: 'Ivy Lee method', origin: 'Ivy Lee, for Charles Schwab, 1918', section: 'today',
    idea: 'Six tasks, in order, one at a time. Simple enough that you actually do it.',
    how: ['At the end of each day, write the six most important tasks for tomorrow', 'Put them in order of importance', 'Tomorrow, work on the first until it is finished, then the next', 'Move anything unfinished to the new list of six'],
    bestFor: 'Focus and decisiveness; people who spend the morning deciding what to do.',
  },
  {
    id: 'frog', name: 'Eat the frog', origin: 'Brian Tracy, after a line attributed to Mark Twain', section: 'today',
    idea: 'Do your hardest, most important task first thing. The rest of the day is easier after that.',
    how: ['Pick the one task you are most likely to put off', 'Do it first, before email and messages', 'Combine with Ivy Lee: the frog is number one'],
    bestFor: 'Procrastination on one dreaded task.',
  },
  {
    id: 'time-blocking', name: 'Time blocking / timeboxing', origin: 'Long-standing practice; popularised by Cal Newport', section: 'today',
    idea: 'Give every task a slot on the calendar. A fixed box also stops work from expanding (Parkinson’s law).',
    how: ['Estimate how long each of today’s tasks will take', 'Place them as blocks on your day, with buffers', 'When a block ends, move on, and re-plan if needed'],
    bestFor: 'Days with meetings, or work that expands to fill the time.',
  },
  {
    id: 'parkinson', name: 'Parkinson’s law', origin: 'C. Northcote Parkinson, 1955',
    idea: '“Work expands to fill the time available for its completion.”',
    how: ['Set shorter, deliberate deadlines for tasks', 'Use timeboxes and the focus timer to hold them'],
    bestFor: 'Tasks that drag on, like reports or tidying.',
  },
  {
    id: 'pomodoro', name: 'Pomodoro Technique', origin: 'Francesco Cirillo, late 1980s', section: 'focus',
    idea: 'Work in short, timed sprints with breaks, so focus stays high and starting feels easy.',
    how: ['Pick one task', 'Work for 25 minutes with no interruptions', 'Take a 5-minute break', 'After four rounds, take a 15–30 minute break'],
    bestFor: 'Getting started, staying focused, and seeing how long tasks really take.',
  },
  {
    id: 'flow-variants', name: '52/17, 90-minute blocks and Flowtime', origin: 'DeskTime study; Kleitman’s ultradian rhythm; Zoe Read-Bivens', section: 'focus',
    idea: 'Variations on Pomodoro for longer focus: fixed longer sprints, or no fixed length at all.',
    how: ['52/17: 52 minutes on, 17 off', '90 minutes: one deep block, then a real rest', 'Flowtime: work until focus fades, rest about a fifth as long'],
    bestFor: 'Deep work that 25 minutes would interrupt.',
  },
  {
    id: 'deep-work', name: 'Deep work', origin: 'Cal Newport, 2016', section: 'focus',
    idea: 'Hard, valuable work needs long stretches of attention without distraction.',
    how: ['Schedule distraction-free blocks', 'Phone away, notifications off', 'Batch shallow work (email, admin) into its own slots'],
    bestFor: 'Writing, coding, studying, design: anything that needs real thinking.',
  },
  {
    id: 'kanban', name: 'Personal Kanban', origin: 'Toyota production system; Jim Benson for personal work', section: 'focus',
    idea: 'See your work flow across columns, and limit how much you start at once.',
    how: ['Columns: To do, Doing, Done', 'Keep a work-in-progress limit (about 3) on Doing', 'Finish before starting something new'],
    bestFor: 'Too many half-finished things at once.',
  },
  {
    id: 'batching', name: 'Task batching', origin: 'Common practice; related to Newport’s shallow work',
    idea: 'Group similar small tasks and do them together, so you switch context less.',
    how: ['Collect similar tasks: calls, emails, errands, payments', 'Do each group in one block at a set time'],
    bestFor: 'Lots of small, similar interruptions.',
  },
  {
    id: 'kaizen', name: 'Kaizen (continuous improvement)', origin: 'Japanese management practice, Toyota', section: 'improve',
    idea: 'Small, steady improvements to how you work add up to big changes, without the strain of a big overhaul.',
    how: ['Each day, notice one small friction in how you work', 'Make one tiny improvement to it', 'Keep going; track the streak, not perfection'],
    bestFor: 'Building better habits and systems over time.',
  },
  {
    id: 'weekly-review', name: 'Weekly review', origin: 'From GTD (David Allen)', section: 'improve',
    idea: 'A short weekly check keeps the whole system trusted and up to date.',
    how: ['Clear your inboxes', 'Look back and look ahead on the calendar', 'Review all open tasks and choose next week’s focus'],
    bestFor: 'Keeping any of these systems working beyond the first week.',
  },
  {
    id: 'smart', name: 'SMART goals', origin: 'George T. Doran, 1981', section: 'improve',
    idea: 'A goal is easier to reach when it is Specific, Measurable, Achievable, Relevant and Time-bound.',
    how: ['Write the goal', 'Check it against each of the five letters', 'Rewrite until it passes all five'],
    bestFor: 'Turning a vague wish (“get fit”) into a plan (“walk 5 km three times a week until March”).',
  },
];
