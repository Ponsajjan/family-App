'use client'

import { useEffect, useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import DropdownSelect from "@/components/DropdownSelect";
import {
  ALL_BIASES, BUSINESS_CHECKLIST, CATEGORIES, PERSONAL_CHECKLIST, TECHNIQUES,
  biasOfTheDay, buildQuiz, categoryName, getBias, relatedOf, searchBiases,
  type Bias, type QuizQuestion,
} from "@/utils/biasUtils";
import { EXPERIMENTS, ExperimentView, experimentsFor } from "./Experiments";
import { btn, btnPrimary, card, chip, field, Choice } from "./ui";

const STORAGE_KEY = 'bias-lab-v1';

type Tab = 'library' | 'experiments' | 'quiz' | 'toolkit';
type Progress = { learned: number[]; saved: number[]; quizBest: number | null; triedExperiments: string[] };
type Filter = 'all' | 'saved' | 'todo' | 'added';

const EMPTY: Progress = { learned: [], saved: [], quizBest: null, triedExperiments: [] };

function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!p || typeof p !== 'object') return EMPTY;
    const nums = (x: unknown) => (Array.isArray(x) ? x.filter(n => typeof n === 'number') : []);
    return {
      learned: nums(p.learned), saved: nums(p.saved),
      quizBest: typeof p.quizBest === 'number' ? p.quizBest : null,
      triedExperiments: Array.isArray(p.triedExperiments) ? p.triedExperiments.filter((s: unknown) => typeof s === 'string') : [],
    };
  } catch {
    return EMPTY;
  }
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'library', label: 'Library' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'toolkit', label: 'Toolkit' },
];

export default function BiasLabPage() {
  const [tab, setTab] = useState<Tab>('library');
  const [biasId, setBiasId] = useState<number | null>(null);
  const [expId, setExpId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  // Library filters live here so they survive opening a bias and coming back.
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { setProgress(loadProgress()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }, [progress, loaded]);

  // New screen starts at the top (the Container scrolls on desktop, the window on mobile).
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [tab, biasId, expId]);

  const toggle = (key: 'learned' | 'saved', id: number) =>
    setProgress(p => ({ ...p, [key]: p[key].includes(id) ? p[key].filter(x => x !== id) : [...p[key], id] }));

  const list = useMemo(() => {
    let l = category ? ALL_BIASES.filter(b => b.category === category) : ALL_BIASES;
    if (filter === 'saved') l = l.filter(b => progress.saved.includes(b.id));
    if (filter === 'todo') l = l.filter(b => !progress.learned.includes(b.id));
    if (filter === 'added') l = l.filter(b => b.added);
    return searchBiases(l, query);
  }, [category, filter, query, progress]);

  const openBias = (id: number) => { setExpId(null); setBiasId(id); };
  const openExperiment = (id: string) => {
    setBiasId(null); setExpId(id); setTab('experiments');
    setProgress(p => (p.triedExperiments.includes(id) ? p : { ...p, triedExperiments: [...p.triedExperiments, id] }));
  };

  const bias = biasId !== null ? getBias(biasId) : undefined;
  const exp = expId ? EXPERIMENTS.find(e => e.id === expId) : undefined;

  let body: React.ReactNode;
  if (bias) {
    // Prev/next walk the list the user came from, or the whole library if the bias isn't in it.
    const nav = list.some(b => b.id === bias.id) ? list : ALL_BIASES;
    body = (
      <BiasDetail
        bias={bias} nav={nav} progress={progress}
        onBack={() => setBiasId(null)} onOpen={openBias} onExperiment={openExperiment}
        onToggle={toggle}
      />
    );
  } else if (exp) {
    body = (
      <>
        <BackLink label="All experiments" onClick={() => setExpId(null)} className="-mb-3" />
        <ExperimentView exp={exp} onOpenBias={openBias} />
      </>
    );
  } else {
    body = (
      <>
        <BackLink href="/apps" label="Apps" className="-mb-3" />
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Bias Lab</h1>
          <p className="text-sm opacity-70">
            The mental shortcuts that quietly bend our judgment. Read about {ALL_BIASES.length} of them, experience them
            in {EXPERIMENTS.length} experiments, and test yourself.
          </p>
        </header>
        <nav aria-label="Sections" className="grid grid-cols-4 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
          {TABS.map(t => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={`py-1.5 text-xs sm:text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
              {t.label}
            </button>
          ))}
        </nav>
        {tab === 'library' && (
          <Library
            list={list} progress={progress} query={query} setQuery={setQuery}
            category={category} setCategory={setCategory} filter={filter} setFilter={setFilter}
            onOpen={openBias}
          />
        )}
        {tab === 'experiments' && <ExperimentList tried={progress.triedExperiments} onOpen={openExperiment} />}
        {tab === 'quiz' && (
          <Quiz best={progress.quizBest} onOpenBias={openBias}
            onFinish={pct => setProgress(p => ({ ...p, quizBest: Math.max(p.quizBest ?? 0, pct) }))} />
        )}
        {tab === 'toolkit' && <Toolkit onOpenBias={openBias} />}
      </>
    );
  }

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">{body}</div>
      </Container>
    </div>
  );
}

// ---------- Library ----------

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'Not learned' },
  { id: 'saved', label: '★ Saved' },
  { id: 'added', label: 'Added to your list' },
];

function Library({ list, progress, query, setQuery, category, setCategory, filter, setFilter, onOpen }: {
  list: Bias[]; progress: Progress; query: string; setQuery: (s: string) => void;
  category: number | null; setCategory: (c: number | null) => void; filter: Filter; setFilter: (f: Filter) => void;
  onOpen: (id: number) => void;
}) {
  // Picked on the client: the server's date can differ from the user's.
  const [today, setToday] = useState<Bias | null>(null);
  useEffect(() => setToday(biasOfTheDay()), []);
  const learned = progress.learned.length;
  const pct = Math.round((learned / ALL_BIASES.length) * 100);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => today && onOpen(today.id)} className={`${card} text-left flex flex-col gap-1 md:hover:bg-field_hover`}>
          <span className="text-xs uppercase tracking-wide opacity-60">Bias of the day</span>
          <span className="font-semibold">{today?.name ?? '\u00a0'}</span>
          <span className="text-sm opacity-70 line-clamp-2">{today?.definition ?? '\u00a0'}</span>
        </button>
        <div className={`${card} flex flex-col gap-2 justify-center`}>
          <span className="text-xs uppercase tracking-wide opacity-60">Your progress</span>
          <span className="text-sm"><b className="text-lg">{learned}</b> of {ALL_BIASES.length} learned</span>
          <div className="h-2 rounded-full bg-field_hover overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Biases learned">
            <div className="h-full rounded-full bg-accent_color" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs opacity-60">Open a bias and tap “Mark as learned”.</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or idea, e.g. “price”"
            aria-label="Search biases" className={field} />
          <DropdownSelect aria-label="Category" wrapperClassName="sm:w-64 shrink-0" value={category ?? ''}
            onChange={e => setCategory(e.target.value ? Number(e.target.value) : null)}>
            <option value="">All categories ({ALL_BIASES.length})</option>
            {CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({ALL_BIASES.filter(b => b.category === c.id).length})</option>
            ))}
          </DropdownSelect>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter">
          {FILTERS.map(f => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 text-xs rounded-full border ${filter === f.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs opacity-60 -mb-3" aria-live="polite">{list.length} {list.length === 1 ? 'result' : 'results'}</p>
      {list.length === 0 ? (
        <p className="text-center text-sm opacity-60 py-6">Nothing matches. Try another word or clear the filters.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map(b => (
            <li key={b.id}>
              <button type="button" onClick={() => onOpen(b.id)}
                className="w-full text-left flex gap-3 p-3 rounded-lg border border-border_color bg-field_color md:hover:bg-field_hover">
                <span className="w-9 shrink-0 text-xs opacity-50 tabular-nums pt-0.5">{b.id}</span>
                <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{b.name}</span>
                    {b.added && <Badge>Added</Badge>}
                    {experimentsFor(b.id).length > 0 && <Badge>Try it</Badge>}
                  </span>
                  <span className="text-sm opacity-70 line-clamp-2">{b.definition}</span>
                </span>
                <span className="flex flex-col items-end gap-1 shrink-0 text-sm" aria-hidden="true">
                  {progress.saved.includes(b.id) && <span title="Saved">★</span>}
                  {progress.learned.includes(b.id) && <span title="Learned" className="text-green-600">✓</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="px-1.5 py-0.5 text-[0.65rem] uppercase tracking-wide rounded border border-border_color opacity-70">{children}</span>;
}

// ---------- Bias detail ----------

function BiasDetail({ bias, nav, progress, onBack, onOpen, onExperiment, onToggle }: {
  bias: Bias; nav: Bias[]; progress: Progress;
  onBack: () => void; onOpen: (id: number) => void; onExperiment: (id: string) => void;
  onToggle: (key: 'learned' | 'saved', id: number) => void;
}) {
  const i = nav.findIndex(b => b.id === bias.id);
  const prev = i > 0 ? nav[i - 1] : null;
  const next = i < nav.length - 1 ? nav[i + 1] : null;
  const learned = progress.learned.includes(bias.id);
  const saved = progress.saved.includes(bias.id);
  const exps = experimentsFor(bias.id);
  const related = relatedOf(bias.id);

  return (
    <>
      <BackLink label="Library" onClick={onBack} className="-mb-3" />
      <header className="flex flex-col gap-1">
        <p className="text-xs opacity-60">
          #{bias.id} · {categoryName(bias.category)}{bias.added && ' · Added (not in your original list)'}
        </p>
        <h1 className="text-2xl font-semibold">{bias.name}</h1>
        {bias.aka && <p className="text-sm opacity-70">Also called: {bias.aka}</p>}
      </header>

      <p className="text-lg leading-relaxed">{bias.definition}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className={card}>
          <h2 className="text-xs uppercase tracking-wide opacity-60 mb-1">In everyday life</h2>
          <p className="text-sm leading-relaxed">{bias.life}</p>
        </section>
        <section className={card}>
          <h2 className="text-xs uppercase tracking-wide opacity-60 mb-1">In business</h2>
          <p className="text-sm leading-relaxed">{bias.business}</p>
        </section>
      </div>
      <section className="p-4 rounded-lg border-2 border-border_active bg-main_background">
        <h2 className="text-xs uppercase tracking-wide opacity-60 mb-1">How to counter it</h2>
        <p className="text-sm leading-relaxed font-medium">{bias.correction}</p>
      </section>

      {bias.note && (
        <p className="text-sm leading-relaxed p-3 rounded-md border border-dashed border-border_color">
          <b>Note: </b>{bias.note}
        </p>
      )}

      {exps.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Experience it yourself</h2>
          {exps.map(e => (
            <button key={e.id} type="button" onClick={() => onExperiment(e.id)} className={`${card} text-left flex items-center justify-between gap-3 md:hover:bg-field_hover`}>
              <span className="flex flex-col">
                <span className="font-medium">{e.title}</span>
                <span className="text-sm opacity-70">{e.teaser}</span>
              </span>
              <span className="text-sm whitespace-nowrap opacity-70">{e.minutes} min →</span>
            </button>
          ))}
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={learned ? btn : btnPrimary} onClick={() => onToggle('learned', bias.id)} aria-pressed={learned}>
          {learned ? '✓ Learned' : 'Mark as learned'}
        </button>
        <button type="button" className={btn} onClick={() => onToggle('saved', bias.id)} aria-pressed={saved}>
          {saved ? '★ Saved' : '☆ Save'}
        </button>
      </div>

      {related.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Related</h2>
          <div className="flex flex-wrap gap-1.5">
            {related.map(r => <button key={r.id} type="button" className={chip} onClick={() => onOpen(r.id)}>{r.name}</button>)}
          </div>
        </section>
      )}

      <nav aria-label="Previous and next" className="flex justify-between gap-2 pt-3 border-t border-border_color">
        {prev ? <button type="button" className={`${btn} text-left max-w-[48%]`} onClick={() => onOpen(prev.id)}>← {prev.name}</button> : <span />}
        {next ? <button type="button" className={`${btn} text-right max-w-[48%]`} onClick={() => onOpen(next.id)}>{next.name} →</button> : <span />}
      </nav>
    </>
  );
}

// ---------- Experiments list ----------

function ExperimentList({ tried, onOpen }: { tried: string[]; onOpen: (id: string) => void }) {
  return (
    <>
      <p className="text-sm opacity-70">
        Reading about a bias is easy; noticing it in yourself is hard. Each experiment takes a minute or two. Answer honestly
        before you read the explanation.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {EXPERIMENTS.map(e => (
          <li key={e.id}>
            <button type="button" onClick={() => onOpen(e.id)} className={`${card} h-full w-full text-left flex flex-col gap-1 md:hover:bg-field_hover`}>
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">{e.title}</span>
                {tried.includes(e.id) && <span className="text-xs text-green-600 whitespace-nowrap">✓ Tried</span>}
              </span>
              <span className="text-sm opacity-70 flex-1">{e.teaser}</span>
              <span className="text-xs opacity-60">{getBias(e.biases[0])?.name} · {e.minutes} min</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// ---------- Quiz ----------

function Quiz({ best, onFinish, onOpenBias }: { best: number | null; onFinish: (pct: number) => void; onOpenBias: (id: number) => void }) {
  const [count, setCount] = useState(10);
  const [category, setCategory] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);

  const start = () => { setQuestions(buildQuiz(count, category)); setIndex(0); setAnswers([]); };

  if (!questions) {
    const available = category ? ALL_BIASES.filter(b => b.category === category).length : ALL_BIASES.length;
    return (
      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">Name that bias</h2>
          <p className="text-sm opacity-70">You get a real-life or business situation. Pick the bias it shows. Every question explains the answer.</p>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Topic
          <DropdownSelect value={category ?? ''} onChange={e => setCategory(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Everything</option>
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </DropdownSelect>
        </label>
        <div className="flex flex-col gap-1 text-sm">
          <span>Questions</span>
          <div className="flex gap-2" role="group" aria-label="Number of questions">
            {[5, 10, 20].map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}
                className={`px-4 py-1.5 rounded-md border ${count === n ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
                {n}
              </button>
            ))}
          </div>
          {count > available && <span className="text-xs opacity-60">This topic has fewer biases, so the quiz will be shorter.</span>}
        </div>
        <div className="flex items-center gap-3">
          <button type="button" className={btnPrimary} onClick={start}>Start quiz</button>
          {best !== null && <span className="text-xs opacity-60">Best score so far: {best}%</span>}
        </div>
      </section>
    );
  }

  const total = questions.length;
  const correct = answers.filter((a, i) => a === questions[i].bias.id).length;

  if (index >= total) {
    const pct = Math.round((correct / total) * 100);
    const missed = questions.filter((q, i) => answers[i] !== q.bias.id);
    return (
      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-col items-center gap-1 py-2">
          <span className="text-4xl font-semibold">{correct}/{total}</span>
          <span className="text-sm opacity-70">
            {pct === 100 ? 'Perfect score!' : pct >= 70 ? 'Great eye for biases.' : pct >= 40 ? 'Good start. Review the ones you missed.' : 'These are tricky. Review them and try again.'}
          </span>
        </div>
        {missed.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Worth a second look</h3>
            <div className="flex flex-wrap gap-1.5">
              {missed.map(q => <button key={q.bias.id} type="button" className={chip} onClick={() => onOpenBias(q.bias.id)}>{q.bias.name}</button>)}
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className={btnPrimary} onClick={start}>New quiz</button>
          <button type="button" className={btn} onClick={() => setQuestions(null)}>Change settings</button>
        </div>
      </section>
    );
  }

  const q = questions[index];
  const answered = answers.length > index;
  const pick = answers[index];
  const choose = (id: number) => {
    if (answered) return;
    const next = [...answers, id];
    setAnswers(next);
    if (next.length === total) {
      const right = next.filter((a, i) => a === questions[i].bias.id).length;
      onFinish(Math.round((right / total) * 100));
    }
  };

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex justify-between text-xs opacity-60">
        <span>Question {index + 1} of {total}</span>
        <span>{correct} correct</span>
      </div>
      <div className="h-1.5 rounded-full bg-field_hover overflow-hidden" aria-hidden="true">
        <div className="h-full bg-accent_color" style={{ width: `${(index / total) * 100}%` }} />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs uppercase tracking-wide opacity-60">{q.kind === 'life' ? 'Everyday situation' : 'Business situation'}</span>
        <p className="text-base leading-relaxed font-medium">{q.scenario}</p>
      </div>
      <p className="text-sm">Which bias is this?</p>
      <div className="flex flex-col gap-2">
        {q.options.map(o => (
          <Choice key={o.id} onClick={() => choose(o.id)} disabled={answered} selected={pick === o.id}
            state={!answered ? null : o.id === q.bias.id ? 'right' : pick === o.id ? 'wrong' : null}>
            {o.name}
          </Choice>
        ))}
      </div>
      {answered && (
        <div className="flex flex-col gap-2 p-3 rounded-md border border-border_color bg-main_background text-sm" role="status">
          <p className="font-semibold">{pick === q.bias.id ? '✓ Correct' : `✗ It was ${q.bias.name}`}</p>
          <p className="opacity-80">{q.bias.definition}</p>
          <p><b>Counter it: </b>{q.bias.correction}</p>
        </div>
      )}
      {answered && (
        <button type="button" className={`${btnPrimary} self-end`} onClick={() => setIndex(i => i + 1)}>
          {index + 1 === total ? 'See results' : 'Next →'}
        </button>
      )}
    </section>
  );
}

// ---------- Toolkit ----------

function Toolkit({ onOpenBias }: { onOpenBias: (id: number) => void }) {
  const [checked, setChecked] = useState<boolean[]>(PERSONAL_CHECKLIST.map(() => false));
  const done = checked.filter(Boolean).length;
  return (
    <>
      <p className="text-sm opacity-70">
        Knowing about biases helps only when you can catch them during a real decision. Use these before anything important.
      </p>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="personal-h">
        <div className="flex items-center justify-between gap-2">
          <h2 id="personal-h" className="font-semibold">Before a personal decision</h2>
          <span className="text-xs opacity-60">{done}/{PERSONAL_CHECKLIST.length} considered</span>
        </div>
        <ul className="flex flex-col gap-1">
          {PERSONAL_CHECKLIST.map((q, i) => (
            <li key={q}>
              <label className="flex items-start gap-3 p-2 rounded-md md:hover:bg-field_hover cursor-pointer text-sm">
                <input type="checkbox" checked={checked[i]} className="mt-0.5 w-4 h-4 shrink-0 accent-current"
                  onChange={() => setChecked(c => c.map((x, k) => (k === i ? !x : x)))} />
                <span className={checked[i] ? 'opacity-60' : ''}>{q}</span>
              </label>
            </li>
          ))}
        </ul>
        {done > 0 && <button type="button" className={`${btn} self-start`} onClick={() => setChecked(PERSONAL_CHECKLIST.map(() => false))}>Clear</button>}
      </section>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="business-h">
        <h2 id="business-h" className="font-semibold">Before a business decision</h2>
        <ul className="flex flex-col divide-y divide-border_color">
          {BUSINESS_CHECKLIST.map(row => (
            <li key={row.area} className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 py-2.5">
              <span className="text-xs uppercase tracking-wide opacity-60 sm:w-36 shrink-0 sm:pt-0.5">{row.area}</span>
              <span className="flex flex-col gap-1.5 flex-1">
                <span className="text-sm">{row.question}</span>
                <span className="flex flex-wrap gap-1.5">
                  {row.biases.map(id => <button key={id} type="button" className={chip} onClick={() => onOpenBias(id)}>{getBias(id)?.name}</button>)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="tech-h">
        <h2 id="tech-h" className="font-semibold">Five techniques that reduce bias</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {TECHNIQUES.map((t, i) => (
            <li key={t.name} className={`${card} flex flex-col gap-1`}>
              <span className="font-medium">{String.fromCharCode(65 + i)}. {t.name}</span>
              <span className="text-sm opacity-80 leading-relaxed">{t.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="text-sm text-center opacity-70 px-4 pb-2">
        The goal is not to have no biases (nobody can), but to question your own assumptions, look at the evidence and
        understand other perspectives before you decide.
      </p>
    </>
  );
}
