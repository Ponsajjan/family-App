'use client'

import { useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import { EISENHOWER, IMPACT_EFFORT, MOSCOW, isOpen, type Task } from "@/utils/plannerUtils";
import { Bucket, DoneCheck, Empty, Intro, card, doneToggle, tag, type TaskActions } from "./ui";

type Method = 'eisenhower' | 'moscow' | 'impact';

type BucketDef = { key: string; title: string; hint: string; short: string; patch: Partial<Task>; match: (t: Task) => boolean; star?: boolean };

const BOARDS: Record<Method, { guide: string; intro: string; clear: Partial<Task>; buckets: BucketDef[]; columns: 2 | 4 }> = {
  eisenhower: {
    guide: 'eisenhower',
    intro: 'Sort by urgent and important. Most real progress comes from the “Schedule” box, so protect time for it.',
    clear: { urgent: undefined, important: undefined },
    columns: 2,
    buckets: EISENHOWER.map(q => ({
      key: q.key, title: q.title, hint: q.hint, short: q.title,
      patch: { urgent: q.urgent, important: q.important },
      match: (t: Task) => t.urgent === q.urgent && t.important === q.important,
      star: q.key === 'schedule',
    })),
  },
  moscow: {
    guide: 'moscow',
    intro: 'Decide what must, should and could be done, and agree what won’t be done this time.',
    clear: { moscow: undefined },
    columns: 2,
    buckets: MOSCOW.map(m => ({
      key: m.id, title: m.title, hint: m.hint, short: m.title.replace(' (this time)', ''),
      patch: { moscow: m.id }, match: (t: Task) => t.moscow === m.id, star: m.id === 'must',
    })),
  },
  impact: {
    guide: 'pareto',
    intro: 'The 80/20 idea: a few tasks bring most of the results. Find them by comparing impact against effort.',
    clear: { impact: undefined, effort: undefined },
    columns: 2,
    buckets: IMPACT_EFFORT.map(q => ({
      key: q.key, title: q.title, hint: q.hint, short: q.title,
      patch: { impact: q.impact, effort: q.effort },
      match: (t: Task) => t.impact === q.impact && t.effort === q.effort, star: q.key === 'quick',
    })),
  },
};

export default function PrioritiseView({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  const [method, setMethod] = useState<Method>('eisenhower');
  const board = BOARDS[method];
  const open = actions.tasks.filter(isOpen);
  const unsorted = open.filter(t => !board.buckets.some(b => b.match(t)));

  return (
    <section className={`${card} flex flex-col gap-4`} aria-labelledby="prio-h">
      <div className="flex flex-col gap-2">
        <h2 id="prio-h" className="font-semibold">Prioritise</h2>
        <SlideSwitch label="Method" value={method} onChange={setMethod}
          options={[{ id: 'eisenhower', label: 'Eisenhower' }, { id: 'moscow', label: 'MoSCoW' }, { id: 'impact', label: 'Impact / effort' }]} />
        <Intro onGuide={() => onGuide(board.guide)}>{board.intro}</Intro>
      </div>

      {open.length === 0 ? <Empty>No open tasks. Add some in the Tasks section first.</Empty> : (
        <>
          {unsorted.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">To sort <span className="font-normal opacity-60">({unsorted.length})</span></h3>
              <ul className="flex flex-col gap-2">
                {unsorted.map(t => (
                  <li key={t.id} className="flex flex-col gap-2 p-2.5 rounded-md border border-border_color bg-main_background">
                    <span className="text-sm break-words">{t.title}</span>
                    <span className="flex flex-wrap gap-1.5">
                      {board.buckets.map(b => (
                        <button key={b.key} type="button" className="px-2.5 py-1 text-xs rounded-full border border-border_color md:hover:bg-field_hover"
                          onClick={() => actions.update(t.id, b.patch)}>
                          {b.short}
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className={`grid gap-3 ${board.columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-4'}`}>
            {board.buckets.map(b => {
              const list = open.filter(b.match);
              return (
                <Bucket key={b.key} title={b.title} hint={b.hint} count={list.length} highlight={b.star}>
                  {list.length === 0 ? <Empty>Nothing here.</Empty> : (
                    <ul className="flex flex-col gap-1.5">
                      {list.map(t => (
                        <li key={t.id} className="flex items-center gap-2 text-sm">
                          <DoneCheck task={t} onToggle={() => actions.update(t.id, doneToggle(t))} />
                          <span className="flex-1 min-w-0 break-words">{t.title}</span>
                          {t.today
                            ? <span className={tag}>Today</span>
                            : <button type="button" className="text-xs underline opacity-70 shrink-0" onClick={() => actions.update(t.id, { today: true })}>+ Today</button>}
                          <button type="button" className="w-6 h-6 rounded-md md:hover:bg-field_hover opacity-60 shrink-0"
                            aria-label={`Move “${t.title}” back to To sort`} title="Sort again" onClick={() => actions.update(t.id, board.clear)}>↺</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Bucket>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
