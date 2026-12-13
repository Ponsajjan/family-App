import type { Task } from "@/utils/plannerUtils";

export const btn = "px-3 py-1.5 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";
export const btnPrimary = "px-3 py-1.5 text-sm rounded-md bg-accent_color_hover text-accent_contrast disabled:opacity-40";
export const field = "w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active";
export const card = "border border-border_color rounded-lg bg-field_color p-4";
export const tag = "px-2 py-0.5 text-[0.7rem] rounded-full border border-border_color";

/** Everything a view needs to change the shared task list. */
export type TaskActions = {
  tasks: Task[];
  update: (id: string, patch: Partial<Task>) => void;
  remove: (id: string) => void;
  add: (title: string, patch?: Partial<Task>) => void;
};

/** Small round "done" checkbox in front of a task title. */
export function DoneCheck({ task, onToggle }: { task: Task; onToggle: () => void }) {
  const done = task.status === 'done';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={done}
      aria-label={done ? `Mark “${task.title}” not done` : `Mark “${task.title}” done`}
      className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center text-[0.65rem] ${done ? 'bg-accent_color_hover border-transparent text-accent_contrast' : 'border-border_active md:hover:bg-field_hover'}`}
    >
      {done && '✓'}
    </button>
  );
}

export const doneToggle = (t: Task): Partial<Task> =>
  t.status === 'done' ? { status: 'todo', doneAt: undefined } : { status: 'done', doneAt: new Date().toISOString() };

/** A titled box used by the matrices and boards. */
export function Bucket({ title, hint, count, children, highlight }: {
  title: string; hint?: string; count?: number; children: React.ReactNode; highlight?: boolean;
}) {
  return (
    <section className={`flex flex-col gap-2 p-3 rounded-lg border ${highlight ? 'border-2 border-border_active' : 'border-border_color'} bg-main_background min-h-[7rem]`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col">
          <h3 className="text-sm font-semibold">{title}</h3>
          {hint && <p className="text-xs opacity-60">{hint}</p>}
        </div>
        {count !== undefined && <span className="text-xs opacity-60 tabular-nums">{count}</span>}
      </div>
      {children}
    </section>
  );
}

/** Intro text at the top of a technique, with a link to its guide entry. */
export function Intro({ children, onGuide }: { children: React.ReactNode; onGuide?: () => void }) {
  return (
    <p className="text-xs opacity-70 leading-relaxed">
      {children}
      {onGuide && <> <button type="button" className="underline" onClick={onGuide}>How it works</button></>}
    </p>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-xs opacity-50 py-2">{children}</p>;
}
