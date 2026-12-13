'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import {
  EMPTY_PLANNER, NEW_TIMER, TIMER_MODES, isOpen, mmss, newId,
  type Planner, type Section, type Task, type TimerState,
} from "@/utils/plannerUtils";
import TasksView from "./TasksView";
import PrioritiseView from "./PrioritiseView";
import TodayView from "./TodayView";
import FocusView, { useFocusTimer } from "./FocusView";
import ImproveView from "./ImproveView";
import GuideView from "./GuideView";
import type { TaskActions } from "./ui";

const STORAGE_KEY = 'work-planner-v1';

const TABS: { id: Section; label: string }[] = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'prioritise', label: 'Prioritise' },
  { id: 'today', label: 'Today' },
  { id: 'focus', label: 'Focus' },
  { id: 'improve', label: 'Improve' },
  { id: 'guide', label: 'Guide' },
];

function load(): { planner: Planner; timer: TimerState | null } {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    const p = raw?.planner;
    const planner: Planner = {
      tasks: Array.isArray(p?.tasks) ? p.tasks.filter((t: Task) => t && typeof t.id === 'string' && typeof t.title === 'string') : [],
      kaizen: Array.isArray(p?.kaizen) ? p.kaizen.filter((k: { date?: unknown; text?: unknown }) => typeof k?.date === 'string' && typeof k?.text === 'string') : [],
      reviewChecks: Array.isArray(p?.reviewChecks) ? p.reviewChecks.filter((n: unknown) => typeof n === 'number') : [],
      reviewWeek: typeof p?.reviewWeek === 'string' ? p.reviewWeek : '',
    };
    const t = raw?.timer;
    const timer = t && TIMER_MODES.some(m => m.id === t.mode) && typeof t.held === 'number' ? { ...NEW_TIMER, ...t } as TimerState : null;
    return { planner, timer };
  } catch {
    return { planner: EMPTY_PLANNER, timer: null };
  }
}

export default function WorkPlannerPage() {
  const [tab, setTab] = useState<Section>('tasks');
  const [guideFocus, setGuideFocus] = useState<string | null>(null);
  const [planner, setPlanner] = useState<Planner>(EMPTY_PLANNER);
  const [savedTimer, setSavedTimer] = useState<TimerState | null>(null);
  const [timerSnap, setTimerSnap] = useState<TimerState | null>(null);
  const [loaded, setLoaded] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { planner, timer } = load();
    setPlanner(planner);
    setSavedTimer(timer);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify({ planner, timer: timerSnap }));
  }, [planner, timerSnap, loaded]);

  useEffect(() => {
    if (tab !== 'guide') { scroller.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); }
  }, [tab]);

  const actions: TaskActions = useMemo(() => ({
    tasks: planner.tasks,
    update: (id, patch) => setPlanner(p => ({ ...p, tasks: p.tasks.map(t => (t.id === id ? { ...t, ...patch } : t)) })),
    remove: id => setPlanner(p => ({ ...p, tasks: p.tasks.filter(t => t.id !== id) })),
    add: (title, patch = {}) => setPlanner(p => ({
      ...p, tasks: [...p.tasks, { id: newId(), title, status: 'todo', createdAt: new Date().toISOString(), ...patch }],
    })),
  }), [planner.tasks]);

  // A finished focus session counts towards its task.
  const onFocusDone = useCallback((taskId: string | null) => {
    if (taskId) setPlanner(p => ({ ...p, tasks: p.tasks.map(t => (t.id === taskId ? { ...t, sessions: (t.sessions ?? 0) + 1 } : t)) }));
  }, []);
  const timer = useFocusTimer(savedTimer, onFocusDone, setTimerSnap);

  // Forget the timer's task if that task is deleted or finished elsewhere.
  useEffect(() => {
    const id = timer.state.taskId;
    if (id && !planner.tasks.some(t => t.id === id && isOpen(t))) timer.setTask(null);
  }, [planner.tasks, timer]);

  const openGuide = (id: string) => { setGuideFocus(id); setTab('guide'); };
  const openTab = (s: Section) => { setGuideFocus(null); setTab(s); };

  const openCount = planner.tasks.filter(isOpen).length;
  const todayCount = planner.tasks.filter(t => t.today && isOpen(t)).length;

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[48rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <header className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold">Work Planner</h1>
              <p className="text-sm opacity-70">
                One task list, many proven ways to work through it. {openCount} open{todayCount ? ` · ${todayCount} for today` : ''}.
              </p>
            </div>
            {timer.running && tab !== 'focus' && (
              <button type="button" onClick={() => setTab('focus')}
                className="shrink-0 px-3 py-1.5 rounded-full bg-accent_color_hover text-accent_contrast text-sm tabular-nums"
                aria-label={`Timer running: ${mmss(timer.shown)}. Open Focus`}>
                ● {mmss(timer.shown)}
              </button>
            )}
          </header>

          <nav aria-label="Sections" className="grid grid-cols-3 sm:grid-cols-6 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => openTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {!loaded ? <p className="text-center opacity-70">Loading…</p>
            : tab === 'tasks' ? <TasksView actions={actions} onGuide={openGuide} />
              : tab === 'prioritise' ? <PrioritiseView actions={actions} onGuide={openGuide} />
                : tab === 'today' ? <TodayView actions={actions} onGuide={openGuide} />
                  : tab === 'focus' ? <FocusView timer={timer} actions={actions} onGuide={openGuide} />
                    : tab === 'improve' ? (
                      <ImproveView planner={planner} setPlanner={setPlanner} onGuide={openGuide}
                        onAddTask={title => actions.add(title, { clarified: true, important: true, urgent: false })} />
                    ) : <GuideView focusId={guideFocus} onOpen={openTab} />}

          {loaded && <p className="text-xs text-center opacity-50 pb-2">Saved only on this device.</p>}
        </div>
      </Container>
    </div>
  );
}
