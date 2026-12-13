'use client'

import { useState } from "react";
import { SMART, WEEKLY_REVIEW, dayKey, kaizenStreak, weekKey, type Planner } from "@/utils/plannerUtils";
import { Intro, btn, btnPrimary, card, field } from "./ui";

export default function ImproveView({ planner, setPlanner, onAddTask, onGuide }: {
  planner: Planner; setPlanner: (fn: (p: Planner) => Planner) => void; onAddTask: (title: string) => void; onGuide: (id: string) => void;
}) {
  return (
    <>
      <Kaizen planner={planner} setPlanner={setPlanner} onGuide={onGuide} />
      <WeeklyReview planner={planner} setPlanner={setPlanner} onGuide={onGuide} />
      <SmartGoal onAddTask={onAddTask} onGuide={onGuide} />
    </>
  );
}

const nice = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

function Kaizen({ planner, setPlanner, onGuide }: { planner: Planner; setPlanner: (fn: (p: Planner) => Planner) => void; onGuide: (id: string) => void }) {
  const today = dayKey();
  const todays = planner.kaizen.find(e => e.date === today);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const streak = kaizenStreak(planner.kaizen);
  const recent = [...planner.kaizen].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  // Last 4 weeks of activity, oldest first.
  const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); return dayKey(d); });
  const logged = new Set(planner.kaizen.map(e => e.date));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setPlanner(p => ({ ...p, kaizen: [...p.kaizen.filter(k => k.date !== today), { date: today, text: t }] }));
    setText(''); setEditing(false);
  };

  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="kaizen-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="kaizen-h" className="font-semibold">Kaizen: one small improvement a day</h2>
        <span className="text-sm whitespace-nowrap"><b className="tabular-nums">{streak}</b> day streak</span>
      </div>
      <Intro onGuide={() => onGuide('kaizen')}>
        Notice one small thing that slowed you down today and improve it a little. Tiny, steady changes add up.
      </Intro>
      {todays && !editing ? (
        <div className="flex items-start justify-between gap-3 p-3 rounded-md border-2 border-border_active bg-main_background">
          <p className="text-sm"><span className="text-xs opacity-60 block">Today</span>{todays.text}</p>
          <button type="button" className="text-xs underline opacity-70 shrink-0" onClick={() => { setText(todays.text); setEditing(true); }}>Edit</button>
        </div>
      ) : (
        <form onSubmit={save} className="flex gap-2">
          <input value={text} onChange={e => setText(e.target.value)} maxLength={160} aria-label="Today's improvement"
            placeholder="e.g. Keep my keys on a hook by the door" className={field} />
          <button type="submit" className={btnPrimary} disabled={!text.trim()}>Save</button>
        </form>
      )}
      <div className="flex flex-col gap-1">
        <span className="text-xs opacity-60">Last 4 weeks</span>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(28, minmax(0, 1fr))' }} role="img"
          aria-label={`${days.filter(d => logged.has(d)).length} of the last 28 days have an improvement`}>
          {days.map(d => (
            <span key={d} title={`${nice(d)}${logged.has(d) ? ': logged' : ''}`}
              className={`block aspect-square rounded-[2px] ${logged.has(d) ? 'bg-accent_color_hover' : 'border border-border_color'} ${d === today ? 'ring-1 ring-offset-1 ring-border_active' : ''}`} />
          ))}
        </div>
      </div>
      {recent.length > 0 && (
        <ul className="flex flex-col divide-y divide-border_color">
          {recent.map(e => (
            <li key={e.date} className="flex gap-3 py-1.5 text-sm">
              <span className="w-24 shrink-0 text-xs opacity-60 pt-0.5">{nice(e.date)}</span>
              <span className="flex-1 break-words">{e.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WeeklyReview({ planner, setPlanner, onGuide }: { planner: Planner; setPlanner: (fn: (p: Planner) => Planner) => void; onGuide: (id: string) => void }) {
  const week = weekKey();
  // A new week starts with a fresh checklist.
  const checks = planner.reviewWeek === week ? planner.reviewChecks : [];
  const toggle = (i: number) => setPlanner(p => {
    const cur = p.reviewWeek === week ? p.reviewChecks : [];
    return { ...p, reviewWeek: week, reviewChecks: cur.includes(i) ? cur.filter(x => x !== i) : [...cur, i] };
  });
  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="review-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="review-h" className="font-semibold">Weekly review</h2>
        <span className="text-xs opacity-60">{checks.length}/{WEEKLY_REVIEW.length} this week</span>
      </div>
      <Intro onGuide={() => onGuide('weekly-review')}>
        About 30 minutes once a week, for example on Friday afternoon or Sunday evening. The list starts fresh every Monday.
      </Intro>
      <ul className="flex flex-col gap-0.5">
        {WEEKLY_REVIEW.map((item, i) => (
          <li key={item}>
            <label className="flex items-start gap-3 p-1.5 rounded-md md:hover:bg-field_hover cursor-pointer text-sm">
              <input type="checkbox" checked={checks.includes(i)} onChange={() => toggle(i)} className="mt-0.5 w-4 h-4 shrink-0 accent-current" />
              <span className={checks.includes(i) ? 'line-through opacity-60' : ''}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      {checks.length === WEEKLY_REVIEW.length && <p className="text-sm text-green-600" role="status">✓ Review done. Have a good week.</p>}
    </section>
  );
}

function SmartGoal({ onAddTask, onGuide }: { onAddTask: (title: string) => void; onGuide: (id: string) => void }) {
  const [goal, setGoal] = useState('');
  const [ok, setOk] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState(false);
  const score = SMART.filter(s => ok[s.key]).length;
  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="smart-h">
      <h2 id="smart-h" className="font-semibold">SMART goal check</h2>
      <Intro onGuide={() => onGuide('smart')}>
        Write a goal, then check it honestly against each letter. Rewrite it until all five are true.
      </Intro>
      <textarea value={goal} onChange={e => { setGoal(e.target.value); setAdded(false); }} rows={2} maxLength={200}
        placeholder="e.g. Walk 5 km three times a week until the end of March" aria-label="Your goal" className={field} />
      <ul className="grid gap-2 sm:grid-cols-5">
        {SMART.map(s => (
          <li key={s.key}>
            <button type="button" aria-pressed={!!ok[s.key]} onClick={() => setOk(o => ({ ...o, [s.key]: !o[s.key] }))}
              className={`w-full h-full flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 p-2.5 rounded-md border text-left ${ok[s.key] ? 'border-2 border-border_active bg-field_hover' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
              <span className="text-lg font-semibold w-6 shrink-0">{ok[s.key] ? '✓' : s.letter}</span>
              <span className="flex flex-col">
                <span className="text-sm font-medium">{s.name}</span>
                <span className="text-xs opacity-70">{s.q}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-sm">{score === 5 ? '✓ A SMART goal.' : `${score} of 5. ${goal.trim() ? 'Rewrite it to make the rest true.' : ''}`}</span>
        <button type="button" className={btn} disabled={!goal.trim() || added}
          onClick={() => { onAddTask(goal.trim()); setAdded(true); }}>{added ? 'Added to tasks' : 'Add as a task'}</button>
      </div>
    </section>
  );
}
