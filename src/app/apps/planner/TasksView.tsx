'use client'

import { useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import { MOSCOW, isOpen, type Task } from "@/utils/plannerUtils";
import { DoneCheck, Empty, Intro, btn, btnPrimary, card, doneToggle, field, tag, type TaskActions } from "./ui";

export default function TasksView({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  return (
    <>
      <Capture actions={actions} onGuide={onGuide} />
      <Triage actions={actions} onGuide={onGuide} />
      <TaskList actions={actions} />
    </>
  );
}

function Capture({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  const [title, setTitle] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    actions.add(t);
    setTitle('');
  };
  return (
    <section className={`${card} flex flex-col gap-2`} aria-labelledby="capture-h">
      <h2 id="capture-h" className="font-semibold">Capture</h2>
      <Intro onGuide={() => onGuide('gtd')}>
        Get every task out of your head and into one list. Don’t sort yet; just write it down.
      </Intro>
      <form onSubmit={submit} className="flex gap-2">
        <input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Pay electricity bill"
          aria-label="New task" className={field} />
        <button type="submit" className={btnPrimary} disabled={!title.trim()}>Add</button>
      </form>
    </section>
  );
}

/** Two-minute rule / GTD clarify: one new item at a time. */
function Triage({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  const inbox = actions.tasks.filter(t => isOpen(t) && !t.clarified);
  const [delegating, setDelegating] = useState(false);
  const [who, setWho] = useState('');
  const t = inbox[0];
  if (!t) return null;
  const finish = (patch: Partial<Task>) => { actions.update(t.id, { clarified: true, ...patch }); setDelegating(false); setWho(''); };
  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="triage-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="triage-h" className="font-semibold">Sort your inbox</h2>
        <span className="text-xs opacity-60">{inbox.length} to sort</span>
      </div>
      <Intro onGuide={() => onGuide('two-minute')}>
        The two-minute rule: if it takes less than two minutes, do it now. Otherwise decide what it needs.
      </Intro>
      <p className="text-lg font-medium break-words p-3 rounded-md border border-border_color bg-main_background">{t.title}</p>
      {!delegating ? (
        <div className="grid gap-2 grid-cols-2">
          <button type="button" className={btnPrimary} onClick={() => finish({ status: 'done', doneAt: new Date().toISOString() })}>
            Under 2 min: done it
          </button>
          <button type="button" className={btn} onClick={() => finish({})}>Keep for later</button>
          <button type="button" className={btn} onClick={() => setDelegating(true)}>Someone else should</button>
          <button type="button" className={btn} onClick={() => actions.remove(t.id)}>Not needed: drop</button>
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (who.trim()) finish({ waitingOn: who.trim() }); }}>
          <input autoFocus value={who} onChange={e => setWho(e.target.value)} maxLength={40} placeholder="Who will do it?" aria-label="Delegate to" className={field} />
          <button type="submit" className={btnPrimary} disabled={!who.trim()}>Delegate</button>
          <button type="button" className={btn} onClick={() => setDelegating(false)}>Back</button>
        </form>
      )}
    </section>
  );
}

function TaskList({ actions }: { actions: TaskActions }) {
  const [show, setShow] = useState<'open' | 'done'>('open');
  const list = actions.tasks
    .filter(t => (show === 'open' ? isOpen(t) : !isOpen(t)))
    .sort((a, b) => show === 'done' ? (b.doneAt ?? '').localeCompare(a.doneAt ?? '') : b.createdAt.localeCompare(a.createdAt));
  const doneCount = actions.tasks.length - actions.tasks.filter(isOpen).length;
  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="list-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="list-h" className="font-semibold">All tasks</h2>
        <SlideSwitch label="Show" value={show} onChange={setShow}
          options={[{ id: 'open', label: `Open (${actions.tasks.length - doneCount})` }, { id: 'done', label: `Done (${doneCount})` }]} />
      </div>
      {list.length === 0 ? <Empty>{show === 'open' ? 'Nothing open. Capture a task above.' : 'Nothing finished yet.'}</Empty> : (
        <ul className="flex flex-col divide-y divide-border_color">
          {list.map(t => (
            <li key={t.id} className="flex items-start gap-3 py-2">
              <span className="pt-0.5"><DoneCheck task={t} onToggle={() => actions.update(t.id, doneToggle(t))} /></span>
              <span className="flex flex-col gap-1 flex-1 min-w-0">
                <span className={`text-sm break-words ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                <TaskTags task={t} />
              </span>
              <button type="button" className="w-7 h-7 rounded-md md:hover:bg-field_hover opacity-70 shrink-0" aria-label={`Delete “${t.title}”`}
                onClick={() => { if (window.confirm(`Delete “${t.title}”?`)) actions.remove(t.id); }}>×</button>
            </li>
          ))}
        </ul>
      )}
      {show === 'done' && doneCount > 0 && (
        <button type="button" className="self-start text-xs underline opacity-70"
          onClick={() => { if (window.confirm(`Delete all ${doneCount} finished tasks?`)) actions.tasks.filter(t => !isOpen(t)).forEach(t => actions.remove(t.id)); }}>
          Clear finished tasks
        </button>
      )}
    </section>
  );
}

/** Small labels showing where a task has been placed by the other techniques. */
export function TaskTags({ task: t }: { task: Task }) {
  const tags: string[] = [];
  if (!t.clarified && isOpen(t)) tags.push('Inbox');
  if (t.today) tags.push('Today');
  if (t.status === 'doing') tags.push('Doing');
  if (t.urgent !== undefined && t.important !== undefined) {
    tags.push(t.urgent && t.important ? 'Do first' : t.important ? 'Schedule' : t.urgent ? 'Delegate' : 'Drop');
  }
  if (t.moscow) tags.push(MOSCOW.find(m => m.id === t.moscow)!.title.replace(' (this time)', ''));
  if (t.impact && t.effort) tags.push(t.impact === 'high' && t.effort === 'low' ? 'Quick win' : `${t.impact} impact · ${t.effort} effort`);
  if (t.waitingOn) tags.push(`Waiting on ${t.waitingOn}`);
  if (t.sessions) tags.push(`${t.sessions} focus session${t.sessions > 1 ? 's' : ''}`);
  if (!tags.length) return null;
  return <span className="flex flex-wrap gap-1">{tags.map(x => <span key={x} className={tag}>{x}</span>)}</span>;
}
