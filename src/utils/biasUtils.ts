import { LIST_BIASES } from "./biasData";
import { ADDED_BIASES } from "./biasExtras";

export type Bias = {
  id: number;
  name: string;
  aka?: string;
  category: number;
  definition: string;
  life: string;
  business: string;
  correction: string;
  /** Clarification shown on the detail page (duplicates, non-standard names). */
  note?: string;
  related?: number[];
  /** Not in the original list; added to fill gaps. */
  added?: boolean;
};

export const CATEGORIES: { id: number; name: string; short: string }[] = [
  { id: 1, name: "Decision-making biases", short: "Decisions" },
  { id: 2, name: "Social and interpersonal biases", short: "Social" },
  { id: 3, name: "Memory and perception biases", short: "Memory" },
  { id: 4, name: "Probability and statistical biases", short: "Probability" },
  { id: 5, name: "Belief and reasoning biases", short: "Beliefs" },
  { id: 6, name: "Business, financial and consumer biases", short: "Money" },
  { id: 7, name: "Self-perception and personal development", short: "Self" },
  { id: 8, name: "Technology, information and media", short: "Tech & media" },
  { id: 9, name: "Additional cognitive biases", short: "More biases" },
  { id: 10, name: "Logical fallacies and reasoning errors", short: "Fallacies" },
];

export const categoryName = (id: number) => CATEGORIES.find(c => c.id === id)?.name ?? '';

export const ALL_BIASES: Bias[] = [...LIST_BIASES, ...ADDED_BIASES];

const BY_ID = new Map(ALL_BIASES.map(b => [b.id, b]));
export const getBias = (id: number) => BY_ID.get(id);

/** Related links are stored one way in the data; make them symmetric here. */
const RELATED = (() => {
  const map = new Map<number, Set<number>>();
  const link = (a: number, b: number) => {
    if (a === b || !BY_ID.has(a) || !BY_ID.has(b)) return;
    if (!map.has(a)) map.set(a, new Set());
    map.get(a)!.add(b);
  };
  for (const b of ALL_BIASES) for (const r of b.related ?? []) { link(b.id, r); link(r, b.id); }
  return map;
})();

export const relatedOf = (id: number): Bias[] =>
  [...(RELATED.get(id) ?? [])].sort((a, b) => a - b).map(i => BY_ID.get(i)!);

export function searchBiases(list: Bias[], query: string): Bias[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const words = q.split(/\s+/);
  const scored = list.map(b => {
    const name = `${b.name} ${b.aka ?? ''}`.toLowerCase();
    const body = `${b.definition} ${b.life} ${b.business} ${b.correction}`.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (name.includes(w)) score += 3;
      else if (body.includes(w)) score += 1;
      else return { b, score: 0 };
    }
    if (name.startsWith(q)) score += 5;
    if (String(b.id) === q) score += 10;
    return { b, score };
  });
  return scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score).map(s => s.b);
}

/** Same bias for everyone on a given calendar day. */
export function biasOfTheDay(date = new Date()): Bias {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return ALL_BIASES[(day * 7919) % ALL_BIASES.length];
}

// ---------- Quiz ----------

export type QuizQuestion = {
  bias: Bias;
  kind: 'life' | 'business';
  scenario: string;
  options: Bias[];
};

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build a scenario quiz. Wrong options come from the same category where possible
 * (harder), but never from the answer's related group, so there is one clear answer.
 */
export function buildQuiz(count: number, category: number | null): QuizQuestion[] {
  const pool = category ? ALL_BIASES.filter(b => b.category === category) : ALL_BIASES;
  // Skip entries that only repeat another one; they would make two answers correct.
  const usable = pool.filter(b => !b.note || !/^Same idea as/.test(b.note));
  return shuffle(usable).slice(0, count).map(bias => {
    const banned = new Set([bias.id, ...(RELATED.get(bias.id) ?? [])]);
    const ok = (b: Bias) => !banned.has(b.id) && !(RELATED.get(b.id)?.has(bias.id));
    const same = shuffle(ALL_BIASES.filter(b => b.category === bias.category && ok(b)));
    const other = shuffle(ALL_BIASES.filter(b => b.category !== bias.category && ok(b)));
    const wrong: Bias[] = [];
    for (const b of [...same.slice(0, 2), ...other, ...same.slice(2)]) {
      if (wrong.length === 3) break;
      if (wrong.every(w => !RELATED.get(w.id)?.has(b.id))) wrong.push(b);
    }
    const kind = Math.random() < 0.5 ? 'life' : 'business';
    return { bias, kind, scenario: bias[kind], options: shuffle([bias, ...wrong]) };
  });
}

// ---------- Toolkit (from the "Practical framework" section) ----------

export const PERSONAL_CHECKLIST = [
  "Am I looking only for information that supports my opinion?",
  "Am I influenced by the first price, estimate or suggestion?",
  "Am I continuing because I have already invested money or effort?",
  "Am I choosing something because everyone else is doing it?",
  "Am I overestimating my knowledge or abilities?",
  "Am I ignoring evidence because it makes me uncomfortable?",
  "Am I considering both positive and negative outcomes?",
  "Am I judging a decision based on its result rather than the quality of the process?",
  "Am I choosing an immediate reward over a more valuable future outcome?",
  "What evidence would change my mind?",
];

export const BUSINESS_CHECKLIST: { area: string; question: string; biases: number[] }[] = [
  { area: "Market research", question: "Are we suffering from confirmation bias?", biases: [1] },
  { area: "Product development", question: "Are we affected by the IKEA effect or sunk cost fallacy?", biases: [86, 5] },
  { area: "Pricing", question: "Are customers influenced by anchoring or decoy pricing?", biases: [2, 88] },
  { area: "Marketing", question: "Are we relying on social proof or scarcity without evidence?", biases: [32, 95] },
  { area: "Hiring", question: "Are we affected by halo effect or in-group bias?", biases: [21, 25] },
  { area: "Project planning", question: "Are we underestimating cost and time?", biases: [100] },
  { area: "Financial decisions", question: "Are we experiencing loss aversion or mental accounting?", biases: [7, 91] },
  { area: "Management", question: "Is groupthink preventing disagreement?", biases: [40] },
  { area: "Data analysis", question: "Are we ignoring survivorship bias or sampling bias?", biases: [59, 60] },
  { area: "Technology", question: "Are we trusting automation without verification?", biases: [111] },
  { area: "Strategy", question: "Are we following trends instead of evaluating market fundamentals?", biases: [23, 78] },
  { area: "Performance", question: "Are we judging decisions by outcomes instead of process quality?", biases: [67] },
];

export const TECHNIQUES: { name: string; text: string }[] = [
  { name: "Pre-mortem analysis", text: "Imagine the decision has failed. Work backward to identify possible reasons for failure before implementation." },
  { name: "Devil's advocate", text: "Assign someone to challenge the proposed decision and present opposing evidence." },
  { name: "Independent estimates", text: "Collect estimates separately before discussing them as a group. This reduces anchoring and groupthink." },
  { name: "Decision journal", text: "Record the decision, assumptions, expected outcome, confidence level and reasons. Review the results later." },
  { name: "Evidence-based review", text: "Establish measurable criteria before making decisions. Compare actual results against those criteria rather than relying on memory or feelings." },
];
