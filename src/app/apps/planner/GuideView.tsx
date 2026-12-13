'use client'

import { useEffect, useRef } from "react";
import { TECHNIQUES, type Section } from "@/utils/plannerUtils";
import { btn, card } from "./ui";

const SECTION_NAME: Record<Section, string> = {
  tasks: 'Tasks', prioritise: 'Prioritise', today: 'Today', focus: 'Focus', improve: 'Improve', guide: 'Guide',
};

/** Every technique explained; the one asked for (if any) is scrolled to and highlighted. */
export default function GuideView({ focusId, onOpen }: { focusId: string | null; onOpen: (s: Section) => void }) {
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    if (focusId) refs.current[focusId]?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [focusId]);

  return (
    <>
      <p className="text-sm opacity-70">
        {TECHNIQUES.length} well-known ways to plan and get work done. Most have a tool in this app; try one for a week
        before switching. They combine well: capture with GTD, sort with Eisenhower, plan with Ivy Lee, work with Pomodoro.
      </p>
      <ul className="flex flex-col gap-3">
        {TECHNIQUES.map(t => (
          <li key={t.id} ref={el => { refs.current[t.id] = el; }} className="scroll-mt-4">
            <article className={`${card} flex flex-col gap-2 ${focusId === t.id ? 'border-2 border-border_active' : ''}`}>
              <div className="flex flex-col">
                <h2 className="font-semibold">{t.name}</h2>
                <p className="text-xs opacity-60">{t.origin}</p>
              </div>
              <p className="text-sm leading-relaxed">{t.idea}</p>
              <ol className="list-decimal pl-5 text-sm flex flex-col gap-0.5 opacity-90">
                {t.how.map(step => <li key={step}>{step}</li>)}
              </ol>
              <p className="text-sm"><b>Best for: </b>{t.bestFor}</p>
              {t.section && (
                <button type="button" className={`${btn} self-start`} onClick={() => onOpen(t.section!)}>
                  Try it in {SECTION_NAME[t.section]} →
                </button>
              )}
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
