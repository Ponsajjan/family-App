'use client'

import { useEffect, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import DropdownSelect from "@/components/DropdownSelect";
import {
  IVY_LEE_MAX, SIZE_LABEL, SIZE_LIMITS, clock, isOpen, overlaps, toMinutes, todayOrdered,
  type Size, type Task,
} from "@/utils/plannerUtils";
import { Bucket, DoneCheck, Empty, Intro, btn, card, doneToggle, field, tag, type TaskActions } from "./ui";

type Method = '135' | 'ivy' | 'blocks';

export default function TodayView({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  const [method, setMethod] = useState<Method>('135');
  const today = todayOrdered(actions.tasks);
  return (
    <>
      <Picker actions={actions} />
      <section className={`${card} flex flex-col gap-4`} aria-labelledby="today-h">
        <div className="flex flex-col gap-2">
          <h2 id="today-h" className="font-semibold">Plan today</h2>
          <SlideSwitch label="Method" value={method} onChange={setMethod}
            options={[{ id: '135', label: '1-3-5' }, { id: 'ivy', label: 'Ivy Lee' }, { id: 'blocks', label: 'Time blocks' }]} />
        </div>
        {today.length === 0 ? <Empty>No tasks picked for today yet. Add some above.</Empty>
          : method === '135' ? <OneThreeFive today={today} actions={actions} onGuide={onGuide} />
            : method === 'ivy' ? <IvyLee today={today} actions={actions} onGuide={onGuide} />
              : <TimeBlocks today={today} actions={actions} onGuide={onGuide} />}
      </section>
    </>
  );
}

/** Add an existing task, or a brand-new one, to today. */
function Picker({ actions }: { actions: TaskActions }) {
  const [title, setTitle] = useState('');
  const candidates = actions.tasks.filter(t => isOpen(t) && !t.today);
  return (
    <section className={`${card} flex flex-col gap-2`} aria-label="Add to today">
      <div className="flex flex-col sm:flex-row gap-2">
        <DropdownSelect aria-label="Add an existing task to today" value="" wrapperClassName="flex-1"
          onChange={e => { if (e.target.value) actions.update(e.target.value, { today: true, rank: Date.now() }); }}>
          <option value="">{candidates.length ? `Add a task to today (${candidates.length} open)…` : 'All open tasks are already in today'}</option>
          {candidates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
        </DropdownSelect>
        <form className="flex gap-2 flex-1" onSubmit={e => {
          e.preventDefault();
          const t = title.trim();
          if (t) { actions.add(t, { today: true, clarified: true, rank: Date.now() }); setTitle(''); }
        }}>
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} placeholder="…or a new task" aria-label="New task for today" className={field} />
          <button type="submit" className={btn} disabled={!title.trim()}>Add</button>
        </form>
      </div>
    </section>
  );
}

function TodayRow({ t, actions, children }: { t: Task; actions: TaskActions; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <DoneCheck task={t} onToggle={() => actions.update(t.id, doneToggle(t))} />
      <span className={`flex-1 min-w-0 break-words ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>{t.title}</span>
      {children}
      <button type="button" className="w-6 h-6 rounded-md md:hover:bg-field_hover opacity-60 shrink-0" title="Not today"
        aria-label={`Remove “${t.title}” from today`} onClick={() => actions.update(t.id, { today: false, rank: undefined, size: undefined, start: undefined, minutes: undefined })}>×</button>
    </div>
  );
}

// ---------- 1-3-5 ----------

function OneThreeFive({ today, actions, onGuide }: { today: Task[]; actions: TaskActions; onGuide: (id: string) => void }) {
  const sizes: Size[] = ['big', 'medium', 'small'];
  const count = (s: Size) => today.filter(t => t.size === s).length;
  const unsized = today.filter(t => !t.size);
  const placed = today.length - unsized.length;
  return (
    <>
      <Intro onGuide={() => onGuide('one-three-five')}>
        A realistic day: <b>1</b> big task, <b>3</b> medium and <b>5</b> small. When a box is full, the rest waits for another day.
      </Intro>
      <p className="text-sm"><b>{placed}</b> of 9 slots planned · {today.filter(t => t.size && !isOpen(t)).length} done</p>
      {unsized.length > 0 && (
        <ul className="flex flex-col gap-2">
          {unsized.map(t => (
            <li key={t.id} className="flex flex-col gap-1.5 p-2.5 rounded-md border border-border_color bg-main_background">
              <span className="text-sm break-words">{t.title}</span>
              <span className="flex flex-wrap gap-1.5">
                {sizes.map(s => {
                  const full = count(s) >= SIZE_LIMITS[s];
                  return (
                    <button key={s} type="button" disabled={full}
                      className="px-2.5 py-1 text-xs rounded-full border border-border_color md:hover:bg-field_hover disabled:opacity-30"
                      title={full ? `${SIZE_LABEL[s]} is full` : undefined}
                      onClick={() => actions.update(t.id, { size: s })}>
                      {SIZE_LABEL[s]} ({count(s)}/{SIZE_LIMITS[s]})
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {sizes.map(s => {
          const list = today.filter(t => t.size === s);
          return (
            <Bucket key={s} title={`${SIZE_LIMITS[s]} ${SIZE_LABEL[s].toLowerCase()}`} count={list.length} highlight={s === 'big'}
              hint={s === 'big' ? 'The one thing that matters most' : s === 'medium' ? 'Solid, needed work' : 'Quick jobs'}>
              {list.length === 0 ? <Empty>Empty slot{SIZE_LIMITS[s] > 1 ? 's' : ''}.</Empty> : (
                <ul className="flex flex-col gap-1.5">
                  {list.map(t => (
                    <li key={t.id}><TodayRow t={t} actions={actions}>
                      <button type="button" className="w-6 h-6 rounded-md md:hover:bg-field_hover opacity-60" title="Change size"
                        aria-label={`Change size of “${t.title}”`} onClick={() => actions.update(t.id, { size: undefined })}>↺</button>
                    </TodayRow></li>
                  ))}
                </ul>
              )}
            </Bucket>
          );
        })}
      </div>
    </>
  );
}

// ---------- Ivy Lee + Eat the frog ----------

function IvyLee({ today, actions, onGuide }: { today: Task[]; actions: TaskActions; onGuide: (id: string) => void }) {
  const move = (i: number, dir: -1 | 1) => {
    const order = [...today];
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    order.forEach((t, k) => actions.update(t.id, { rank: k }));
  };
  const firstOpen = today.findIndex(isOpen);
  return (
    <>
      <Intro onGuide={() => onGuide('ivy-lee')}>
        Six tasks, most important first. Work on number one until it’s finished, then the next. Make number one your
        <b> frog</b>, the task you’d most like to avoid.{' '}
        <button type="button" className="underline" onClick={() => onGuide('frog')}>Eat the frog</button>
      </Intro>
      {today.length > IVY_LEE_MAX && (
        <p className="text-xs p-2 rounded-md border border-border_color bg-main_background">
          You have {today.length} tasks for today. Ivy Lee keeps it to {IVY_LEE_MAX}; the ones below the line wait for tomorrow.
        </p>
      )}
      <ol className="flex flex-col gap-1.5">
        {today.map((t, i) => (
          <li key={t.id} className={`flex items-center gap-2 p-2.5 rounded-md border ${i === firstOpen ? 'border-2 border-border_active' : 'border-border_color'} bg-main_background ${i >= IVY_LEE_MAX ? 'opacity-50' : ''} ${i === IVY_LEE_MAX ? 'mt-3' : ''}`}>
            <span className="w-5 text-sm font-semibold tabular-nums text-center shrink-0">{i + 1}</span>
            <div className="flex-1 min-w-0"><TodayRow t={t} actions={actions}>
              {i === 0 && <span className={tag}>Frog</span>}
              {i === firstOpen && isOpen(t) && <span className={tag}>Now</span>}
              <span className="flex shrink-0">
                <button type="button" className="w-6 h-6 rounded-md md:hover:bg-field_hover disabled:opacity-20" disabled={i === 0}
                  aria-label={`Move “${t.title}” up`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="w-6 h-6 rounded-md md:hover:bg-field_hover disabled:opacity-20" disabled={i === today.length - 1}
                  aria-label={`Move “${t.title}” down`} onClick={() => move(i, 1)}>↓</button>
              </span>
            </TodayRow></div>
          </li>
        ))}
      </ol>
    </>
  );
}

// ---------- Time blocks ----------

const DAY_START = 6 * 60, DAY_END = 23 * 60;
const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240];

function TimeBlocks({ today, actions, onGuide }: { today: Task[]; actions: TaskActions; onGuide: (id: string) => void }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => { const d = new Date(); setNow(d.getHours() * 60 + d.getMinutes()); };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);
  const clash = overlaps(today);
  const blocks = today.filter(t => toMinutes(t.start) !== null && t.minutes);
  const planned = blocks.reduce((s, t) => s + (t.minutes ?? 0), 0);
  // Show only the planned part of the day (an hour either side, at least 6 hours), at a readable scale.
  const starts = blocks.map(t => toMinutes(t.start)!), ends = blocks.map(t => toMinutes(t.start)! + (t.minutes ?? 0));
  let from = Math.floor((Math.min(...starts, now ?? 9 * 60) - 60) / 60) * 60;
  let to = Math.ceil((Math.max(...ends, (now ?? 9 * 60) + 60) + 60) / 60) * 60;
  if (to - from < 360) to = from + 360;
  from = Math.max(DAY_START, from); to = Math.min(DAY_END, Math.max(to, from + 360));
  const span = to - from;
  const pct = (m: number) => `${((Math.min(Math.max(m, from), to) - from) / span) * 100}%`;

  /** Put the first unscheduled task right after the last block (or at the next quarter hour). */
  const nextFree = () => {
    const ends = blocks.map(t => toMinutes(t.start)! + (t.minutes ?? 0));
    const base = Math.max(now !== null ? Math.ceil(now / 15) * 15 : 9 * 60, ...ends, DAY_START);
    const h = Math.floor(base / 60) % 24, m = base % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return (
    <>
      <Intro onGuide={() => onGuide('time-blocking')}>
        Give each task a slot in your day. A fixed box keeps work from stretching to fill the time (Parkinson’s law).
        Leave gaps for the unexpected.
      </Intro>
      <ul className="flex flex-col gap-2">
        {today.map(t => (
          <li key={t.id} className={`flex flex-col gap-2 p-2.5 rounded-md border ${clash.has(t.id) ? 'border-red-600' : 'border-border_color'} bg-main_background`}>
            <TodayRow t={t} actions={actions} />
            <div className="flex items-center gap-2 flex-wrap">
              {t.start ? (
                <>
                  <span className="w-36 shrink-0">
                    <input type="time" value={t.start} step={900} aria-label={`Start time for “${t.title}”`}
                      onChange={e => actions.update(t.id, { start: e.target.value || undefined })} className={field} />
                  </span>
                  <DropdownSelect aria-label={`Length of “${t.title}”`} wrapperClassName="w-32" value={t.minutes ?? 30}
                    onChange={e => actions.update(t.id, { minutes: Number(e.target.value) })}>
                    {LENGTHS.map(m => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} h`}</option>)}
                  </DropdownSelect>
                  <button type="button" className="text-xs underline opacity-70" onClick={() => actions.update(t.id, { start: undefined, minutes: undefined })}>Unschedule</button>
                </>
              ) : (
                <button type="button" className={btn} onClick={() => actions.update(t.id, { start: nextFree(), minutes: t.minutes ?? 30 })}>+ Give it a time</button>
              )}
              {clash.has(t.id) && <span className="text-xs text-red-600">Overlaps another block</span>}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-xs opacity-70">
          <span>{clock(from)} – {clock(to)}</span>
          <span>{Math.floor(planned / 60)}h {planned % 60}m planned</span>
        </div>
        <div className="relative rounded-md border border-border_color bg-main_background overflow-hidden" role="img"
          style={{ height: `${(span / 60) * 4}rem` }}
          aria-label={`${blocks.length} time blocks planned between ${clock(from)} and ${clock(to)}`}>
          {Array.from({ length: span / 60 + 1 }, (_, i) => from + i * 60).map(m => (
            <div key={m} className="absolute left-0 right-0 flex items-start" style={{ top: pct(m) }}>
              <span className={`w-14 text-[0.65rem] opacity-50 pl-1.5 bg-main_background ${m === from ? '' : m === to ? '-translate-y-full' : '-translate-y-1/2'}`}>{clock(m).replace(':00', '')}</span>
              <span className="flex-1 border-t border-dashed border-border_color opacity-40" />
            </div>
          ))}
          {blocks.map(t => {
            const s = toMinutes(t.start)!, e = s + (t.minutes ?? 0);
            if (e <= from || s >= to) return null;
            return (
              <div key={t.id} title={`${t.title} · ${clock(s)}–${clock(e)}`}
                className={`absolute left-14 right-2 rounded-md px-2 py-1 text-xs leading-tight overflow-hidden ${t.status === 'done' ? 'bg-field_hover line-through' : 'bg-accent_color_hover text-accent_contrast'} ${clash.has(t.id) ? 'ring-2 ring-red-600' : ''}`}
                style={{ top: pct(s), height: `calc(${pct(e)} - ${pct(s)} - 2px)` }}>
                <span className="font-medium">{t.title}</span> <span className="opacity-70">{clock(s)}</span>
              </div>
            );
          })}
          {now !== null && now >= from && now <= to && (
            <div className="absolute left-12 right-0 border-t-2 border-red-600" style={{ top: pct(now) }} aria-hidden="true">
              <span className="absolute -left-1 -top-1 w-2 h-2 rounded-full bg-red-600" />
            </div>
          )}
        </div>
      </div>
      {blocks.length === 0 && <p className="text-xs opacity-60">Tap <b>+ Give it a time</b> on a task to place it on the day.</p>}
    </>
  );
}
