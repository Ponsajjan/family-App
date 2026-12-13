import { useEffect, useMemo, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import {
  JOURNAL_METHODS, JOURNAL_TIPS, JOURNAL_WHEN, STARTERS, WEEK_PLAN, isIndian, methodById,
  type JournalMethod, type JournalWhen,
} from "@/utils/philosophyData";
import PageMaker from "./PageMaker";
import { SchoolLink, btn, card, chip, type Focus, type Nav } from "./ui";

/** Every question-style prompt, for the prompt roll. */
const ROLL = JOURNAL_METHODS.flatMap(m => m.prompts.filter(p => p.endsWith('?')).map(text => ({ text, method: m.id })));

export const methodPage = (m: JournalMethod) => ({
  title: m.name,
  subtitle: m.idea,
  prompts: m.prompts.map(text => ({ text, lines: m.id === 'morning-pages' ? 12 : 3 })),
});

export default function WriteView({ focus, nav }: { focus: Focus | null; nav: Nav }) {
  const [when, setWhen] = useState<JournalWhen | 'all'>('all');
  const [origin, setOrigin] = useState<'all' | 'india'>('all');
  const [open, setOpen] = useState<string | null>(focus?.id ?? null);
  const [roll, setRoll] = useState<number | null>(null);

  useEffect(() => {
    if (!focus) return;
    setOpen(focus.id); setWhen('all'); setOrigin('all');
    setTimeout(() => document.getElementById(`method-${focus.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [focus]);

  const list = useMemo(() => JOURNAL_METHODS
    .filter(m => when === 'all' || m.when === when)
    .filter(m => origin === 'all' || m.schools.some(isIndian)),
  [when, origin]);

  const openMethod = (id: string) => {
    setWhen('all'); setOrigin('all'); setOpen(id);
    setTimeout(() => document.getElementById(`method-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const rollPrompt = () => setRoll(r => {
    let n = Math.floor(Math.random() * ROLL.length);
    if (n === r) n = (n + 1) % ROLL.length;
    return n;
  });
  const rolled = roll !== null ? ROLL[roll] : null;

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-2`}>
        <h2 className="font-semibold">Your journal stays yours</h2>
        <p className="text-sm opacity-80 leading-relaxed">
          This app doesn’t keep a journal for you. Write on paper or in your own notes app; it’s more private and it’s yours for life.
          Here you’ll find journaling methods from different traditions, prompts, and a page for each one that you can copy, share or print.
        </p>
      </section>

      {/* Prompt roll */}
      <section className={`${card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Not sure where to start?</h2>
          <button type="button" className={btn} onClick={rollPrompt}>🎲 {rolled ? 'Another prompt' : 'Give me a prompt'}</button>
        </div>
        {rolled ? (
          <div className="p-3 rounded-md border border-border_active bg-main_background flex flex-col gap-1" aria-live="polite">
            <p className="text-base">{rolled.text}</p>
            <button type="button" className="self-start text-xs underline opacity-70" onClick={() => openMethod(rolled.method)}>
              From: {methodById(rolled.method)?.name} →
            </button>
          </div>
        ) : (
          <p className="text-xs opacity-70">One question, picked at random from {ROLL.length} prompts across every method below.</p>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Sentence starters for a blank page</summary>
          <ul className="mt-2 grid sm:grid-cols-2 gap-1.5">
            {STARTERS.map(s => <li key={s} className="px-2 py-1 rounded border border-border_color bg-main_background">{s}</li>)}
          </ul>
        </details>
      </section>

      {/* Methods */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">{JOURNAL_METHODS.length} ways to journal</h2>
          <p className="text-xs opacity-70">Pick one that fits the moment. Open it for the method, prompts, helper notes and a ready page.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="When">
            {[{ id: 'all' as const, label: 'All' }, ...JOURNAL_WHEN].map(w => (
              <button key={w.id} type="button" onClick={() => setWhen(w.id)} aria-pressed={when === w.id}
                className={`${chip} ${when === w.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
                {w.label}
              </button>
            ))}
          </div>
          <SlideSwitch label="Tradition" value={origin} onChange={setOrigin} className="ml-auto"
            options={[{ id: 'all', label: 'All' }, { id: 'india', label: 'From India' }]} />
        </div>
        <ul className="flex flex-col gap-2">
          {list.map(m => (
            <MethodCard key={m.id} m={m} open={open === m.id} onToggle={() => setOpen(o => (o === m.id ? null : m.id))} nav={nav} />
          ))}
          {!list.length && <li className="text-sm opacity-60 text-center py-4">No method matches. Try “All”.</li>}
        </ul>
      </section>

      {/* A first week */}
      <section className={`${card} flex flex-col gap-2`}>
        <h2 className="font-semibold">A first week</h2>
        <p className="text-xs opacity-70">New to journaling? Try a different tradition each day, then keep the ones that suit you.</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {WEEK_PLAN.map(d => (
            <div key={d.day} className="contents">
              <dt className="opacity-60">{d.day}</dt>
              <dd className="flex flex-wrap gap-x-2">
                {d.methods.map((id, i) => (
                  <span key={id}>
                    <button type="button" className="underline text-left" onClick={() => openMethod(id)}>{methodById(id)?.name}</button>
                    {i < d.methods.length - 1 && <span className="opacity-60"> + </span>}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Helper notes */}
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Helper notes</h2>
        <ul className="grid sm:grid-cols-2 gap-2">
          {JOURNAL_TIPS.map(t => (
            <li key={t.title} className={`${card} !p-3 text-sm`}>
              <p className="font-semibold">{t.title}</p>
              <p className="opacity-80 mt-0.5 leading-relaxed">{t.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function MethodCard({ m, open, onToggle, nav }: { m: JournalMethod; open: boolean; onToggle: () => void; nav: Nav }) {
  const whenLabel = JOURNAL_WHEN.find(w => w.id === m.when)?.label;
  return (
    <li id={`method-${m.id}`} className={`${card} !p-0 scroll-mt-4 ${open ? 'border-border_active' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 p-4 text-left md:hover:bg-field_hover rounded-lg">
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-sm">{m.name}</span>
          <span className="text-xs opacity-60">{whenLabel} · {m.minutes} min</span>
        </span>
        <span aria-hidden="true" className={`text-sm opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="opacity-60">From</span>
            {m.schools.map(s => <SchoolLink key={s} id={s} nav={nav} />)}
            {m.source && <span className="opacity-80">{m.source}</span>}
          </div>
          <p className="text-sm opacity-80 leading-relaxed">{m.idea}</p>
          <div className="p-3 rounded-md border border-border_color bg-main_background">
            <p className="text-xs font-semibold mb-1">Helper notes</p>
            <ul className="text-sm flex flex-col gap-1 list-disc pl-5">
              {m.tips.map(t => <li key={t}>{t}</li>)}
            </ul>
          </div>
          <PageMaker spec={methodPage(m)} />
        </div>
      )}
    </li>
  );
}
