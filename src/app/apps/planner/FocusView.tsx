'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import DropdownSelect from "@/components/DropdownSelect";
import {
  NEW_TIMER, TIMER_MODES, isOpen, mmss, periodMs,
  type Phase, type Status, type Task, type TimerMode, type TimerState,
} from "@/utils/plannerUtils";
import { Bucket, DoneCheck, Empty, Intro, btn, btnPrimary, card, doneToggle, type TaskActions } from "./ui";

const WIP_LIMIT = 3;

/** A short two-tone chime, made with Web Audio so no sound file is needed. */
function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 660].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.25;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.start(t); o.stop(t + 0.45);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch { /* sound is optional */ }
}

export type FocusTimer = {
  state: TimerState;
  /** Time left (countdown) or elapsed (Flowtime focus) right now, in ms. */
  shown: number;
  running: boolean;
  message: string;
  setMode: (m: TimerMode) => void;
  setTask: (id: string | null) => void;
  start: () => void;
  pause: () => void;
  skip: () => void;
  reset: () => void;
  flowBreak: () => void;
};

/**
 * The timer engine. Lives in the page so it keeps running while you look at other sections.
 * `onFocusDone` is called with the task id when a focus period finishes.
 */
export function useFocusTimer(saved: TimerState | null, onFocusDone: (taskId: string | null) => void, onSave: (t: TimerState) => void): FocusTimer {
  const [state, setState] = useState<TimerState>(saved ?? NEW_TIMER);
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState('');
  const doneRef = useRef(onFocusDone);
  doneRef.current = onFocusDone;

  useEffect(() => { if (saved) setState(saved); }, [saved]);
  useEffect(() => { onSave(state); }, [state, onSave]);

  const running = state.at !== null;
  const flow = state.mode === 'flowtime';

  /** Move to the next phase (paused), counting a finished focus period. */
  const advance = useCallback((s: TimerState, finishedFocus: boolean, flowBreakMs?: number): TimerState => {
    const m = TIMER_MODES.find(x => x.id === s.mode)!;
    if (s.phase === 'work') {
      const round = finishedFocus ? s.round + 1 : s.round;
      const phase: Phase = m.every && round > 0 && round % m.every === 0 ? 'long' : 'break';
      const held = s.mode === 'flowtime' ? (flowBreakMs ?? 0) : periodMs(s.mode, phase);
      return { ...s, phase, at: null, held, round, full: held };
    }
    return { ...s, phase: 'work', at: null, held: periodMs(s.mode, 'work'), full: periodMs(s.mode, 'work') };
  }, []);

  // Tick while running; finish the period when its time is up.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || (flow && state.phase === 'work')) return;
    if (state.at !== null && now >= state.at) {
      chime();
      if (state.phase === 'work') {
        doneRef.current(state.taskId);
        setMessage('Focus session done. Time for a break.');
      } else {
        setMessage('Break over. Ready for the next session?');
      }
      setState(s => advance(s, s.phase === 'work'));
    }
  }, [now, running, flow, state.at, state.phase, state.taskId, advance]);

  const shown = !running ? state.held
    : flow && state.phase === 'work' ? now - state.at! + state.held
      : Math.max(0, state.at! - now);

  return {
    state, shown, running, message,
    setMode: m => { setMessage(''); setState(s => ({ ...NEW_TIMER, mode: m, held: periodMs(m, 'work'), full: periodMs(m, 'work'), taskId: s.taskId })); },
    setTask: id => setState(s => ({ ...s, taskId: id })),
    start: () => {
      setMessage(''); setNow(Date.now());
      setState(s => ({ ...s, at: flow && s.phase === 'work' ? Date.now() : Date.now() + s.held }));
    },
    pause: () => setState(s => {
      if (s.at === null) return s;
      const t = Date.now();
      const held = s.mode === 'flowtime' && s.phase === 'work' ? t - s.at + s.held : Math.max(0, s.at - t);
      return { ...s, at: null, held };
    }),
    skip: () => { setMessage(''); setState(s => advance(s, false)); },
    reset: () => { setMessage(''); setState(s => ({ ...NEW_TIMER, mode: s.mode, held: periodMs(s.mode, 'work'), full: periodMs(s.mode, 'work'), taskId: s.taskId })); },
    flowBreak: () => {
      const worked = shown;
      if (worked < 60000) return;
      doneRef.current(state.taskId);
      chime();
      setMessage(`You focused for ${mmss(worked)}. Rest for about a fifth of that.`);
      // Flowtime break: about a fifth of the time worked, at least 2 minutes.
      setState(s => ({ ...advance(s, true, Math.max(120000, Math.round(worked / 5 / 60000) * 60000)) }));
    },
  };
}

export default function FocusView({ timer, actions, onGuide }: { timer: FocusTimer; actions: TaskActions; onGuide: (id: string) => void }) {
  return (
    <>
      <TimerCard timer={timer} tasks={actions.tasks} onGuide={onGuide} />
      <Kanban actions={actions} onGuide={onGuide} />
    </>
  );
}

function TimerCard({ timer, tasks, onGuide }: { timer: FocusTimer; tasks: Task[]; onGuide: (id: string) => void }) {
  const { state, shown, running } = timer;
  const mode = TIMER_MODES.find(m => m.id === state.mode)!;
  const flow = state.mode === 'flowtime';
  const total = flow && state.phase === 'work' ? 0 : state.full || periodMs(state.mode, state.phase) || 1;
  const progress = total ? 1 - shown / total : 0;
  const open = tasks.filter(isOpen);
  const task = tasks.find(t => t.id === state.taskId);
  const phaseName = state.phase === 'work' ? 'Focus' : state.phase === 'long' ? 'Long break' : 'Break';
  const R = 54, C = 2 * Math.PI * R;
  // Nothing has been timed yet in this period.
  const fresh = flow && state.phase === 'work' ? state.held === 0 : state.held === (state.full ?? periodMs(state.mode, state.phase));

  return (
    <section className={`${card} flex flex-col gap-4`} aria-labelledby="timer-h">
      <div className="flex flex-col gap-2">
        <h2 id="timer-h" className="font-semibold">Focus timer</h2>
        <SlideSwitch label="Timer method" value={state.mode} onChange={timer.setMode}
          options={TIMER_MODES.map(m => ({ id: m.id, label: m.id === 'ultradian' ? '90 min' : m.name }))} />
        <Intro onGuide={() => onGuide(state.mode === 'pomodoro' ? 'pomodoro' : 'flow-variants')}>{mode.blurb}</Intro>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Working on
        <DropdownSelect value={state.taskId ?? ''} onChange={e => timer.setTask(e.target.value || null)}>
          <option value="">No particular task</option>
          {open.map(t => <option key={t.id} value={t.id}>{t.title}{t.sessions ? ` (${t.sessions} done)` : ''}</option>)}
        </DropdownSelect>
      </label>

      <div className="flex flex-col items-center gap-2">
        <div className="relative w-48 h-48">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="6" className="stroke-field_hover" />
            {!flow || state.phase !== 'work' ? (
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="6" strokeLinecap="round"
                className={state.phase === 'work' ? 'stroke-accent_color_hover' : 'stroke-green-600'}
                strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))} />
            ) : (
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="6" className="stroke-accent_color_hover" strokeDasharray="2 6" />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center" aria-live="off">
            <span className="text-xs uppercase tracking-wide opacity-60">{phaseName}</span>
            <span className="text-4xl font-semibold tabular-nums" role="timer">{mmss(shown)}</span>
            {state.mode === 'pomodoro' && <span className="text-xs opacity-60">Round {(state.round % 4) + (state.phase === 'work' ? 1 : 0) || 4} of 4</span>}
            {flow && state.phase === 'work' && <span className="text-xs opacity-60">counting up</span>}
          </div>
        </div>
        {task && <p className="text-sm text-center">On: <b>{task.title}</b></p>}
        {timer.message && <p className="text-sm text-center" role="status">{timer.message}</p>}
        <div className="flex gap-2">
          {running
            ? <button type="button" className={btnPrimary} onClick={timer.pause}>Pause</button>
            : <button type="button" className={btnPrimary} onClick={timer.start}>{fresh ? (state.phase === 'work' ? 'Start focus' : 'Start break') : 'Resume'}</button>}
          {flow && state.phase === 'work'
            ? <button type="button" className={btn} onClick={timer.flowBreak} disabled={shown < 60000}>Take a break</button>
            : <button type="button" className={btn} onClick={timer.skip}>Skip {state.phase === 'work' ? 'to break' : 'break'}</button>}
          <button type="button" className={btn} onClick={timer.reset}>Reset</button>
        </div>
      </div>
    </section>
  );
}

const COLUMNS: { id: Status; title: string }[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' },
];

function Kanban({ actions, onGuide }: { actions: TaskActions; onGuide: (id: string) => void }) {
  const { tasks, update } = actions;
  const doing = tasks.filter(t => t.status === 'doing').length;
  const move = (t: Task, to: Status) => {
    if (to === 'done') update(t.id, { status: 'done', doneAt: new Date().toISOString() });
    else update(t.id, { status: to, doneAt: undefined });
  };
  const doneRecent = tasks.filter(t => t.status === 'done').sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')).slice(0, 8);
  return (
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="kanban-h">
      <div className="flex flex-col gap-1">
        <h2 id="kanban-h" className="font-semibold">Kanban board</h2>
        <Intro onGuide={() => onGuide('kanban')}>
          Move tasks across as you work. Keep at most {WIP_LIMIT} in <b>Doing</b>: finishing beats starting.
        </Intro>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {COLUMNS.map((col, ci) => {
          const list = col.id === 'done' ? doneRecent : tasks.filter(t => t.status === col.id);
          const full = col.id === 'doing' && doing >= WIP_LIMIT;
          return (
            <Bucket key={col.id} title={col.title}
              hint={col.id === 'doing' ? `${doing} of ${WIP_LIMIT} allowed` : col.id === 'done' ? 'Most recent' : undefined}
              count={col.id === 'done' ? tasks.filter(t => t.status === 'done').length : list.length}
              highlight={full}>
              {list.length === 0 ? <Empty>{col.id === 'todo' ? 'Add tasks in the Tasks section.' : 'Nothing here yet.'}</Empty> : (
                <ul className="flex flex-col gap-1.5">
                  {list.map(t => {
                    const prev = COLUMNS[ci - 1], next = COLUMNS[ci + 1];
                    const blocked = next?.id === 'doing' && doing >= WIP_LIMIT;
                    return (
                      <li key={t.id} className="flex items-center gap-2 p-2 rounded-md border border-border_color bg-field_color text-sm">
                        <DoneCheck task={t} onToggle={() => update(t.id, doneToggle(t))} />
                        <span className={`flex-1 min-w-0 break-words ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                        {prev && <button type="button" className="w-7 h-7 rounded-md md:hover:bg-field_hover" aria-label={`Move “${t.title}” to ${prev.title}`} onClick={() => move(t, prev.id)}>←</button>}
                        {next && (
                          <button type="button" className="w-7 h-7 rounded-md md:hover:bg-field_hover disabled:opacity-30" disabled={blocked}
                            title={blocked ? `Doing is full (${WIP_LIMIT}). Finish something first.` : undefined}
                            aria-label={`Move “${t.title}” to ${next.title}`} onClick={() => move(t, next.id)}>→</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Bucket>
          );
        })}
      </div>
    </section>
  );
}
