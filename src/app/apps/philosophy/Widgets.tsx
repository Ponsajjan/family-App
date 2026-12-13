import { useEffect, useState } from "react";
import { btn, btnPrimary, field } from "./ui";

/** Breath pacer: 4 counts in, 6 counts out, with a circle that grows and shrinks. */
export function BreathPacer() {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'in' | 'out'>('out');
  const [rounds, setRounds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const ms = phase === 'in' ? 4000 : 6000;
    const t = setTimeout(() => {
      if (phase === 'out') setRounds(r => r + 1);
      setPhase(p => (p === 'in' ? 'out' : 'in'));
    }, ms);
    return () => clearTimeout(t);
  }, [running, phase]);

  const start = () => { setRounds(0); setPhase('in'); setRunning(true); };
  const stop = () => { setRunning(false); setPhase('out'); };
  const big = running && phase === 'in';

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="relative w-40 h-40 flex items-center justify-center">
        <span aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-border_active bg-main_background ease-in-out"
          style={{ transform: `scale(${big ? 1 : 0.55})`, transitionProperty: 'transform', transitionDuration: running ? (phase === 'in' ? '4s' : '6s') : '0.4s' }} />
        <span className="relative text-sm font-medium" aria-live="polite">
          {running ? (phase === 'in' ? 'Breathe in… 4' : 'Breathe out… 6') : 'Ready'}
        </span>
      </div>
      <p className="text-xs opacity-60 tabular-nums">{rounds} {rounds === 1 ? 'breath' : 'breaths'}{rounds >= 12 ? ' · about two minutes, well done' : ''}</p>
      {running
        ? <button type="button" className={btn} onClick={stop}>Stop</button>
        : <button type="button" className={btnPrimary} onClick={start}>Start breathing</button>}
    </div>
  );
}

/** Stoic sorter: list what bothers you, then sort into "up to me" / "not up to me". */
export function ControlSorter() {
  const [text, setText] = useState('');
  const [items, setItems] = useState<{ id: number; text: string; mine: boolean | null }[]>([]);

  const add = () => {
    const t = text.trim();
    if (!t) return;
    setItems(xs => [...xs, { id: Date.now(), text: t, mine: null }]);
    setText('');
  };
  const set = (id: number, mine: boolean | null) => setItems(xs => xs.map(x => (x.id === id ? { ...x, mine } : x)));

  const column = (title: string, mine: boolean, hint: string) => {
    const list = items.filter(x => x.mine === mine);
    return (
      <div className="flex flex-col gap-1.5 p-3 rounded-md border border-border_color bg-main_background min-h-[6rem]">
        <h4 className="text-sm font-semibold">{title}</h4>
        <p className="text-xs opacity-60">{hint}</p>
        {list.map(x => (
          <button key={x.id} type="button" onClick={() => set(x.id, null)} className="text-left text-sm p-1.5 rounded border border-border_color md:hover:bg-field_hover"
            aria-label={`${x.text}: move back to unsorted`}>
            {x.text}
          </button>
        ))}
      </div>
    );
  };

  const unsorted = items.filter(x => x.mine === null);
  return (
    <div className="flex flex-col gap-3">
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); add(); }}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={120} className={field}
          placeholder="Something that’s bothering you" aria-label="Something that’s bothering you" />
        <button type="submit" className={btn} disabled={!text.trim()}>Add</button>
      </form>
      {unsorted.map(x => (
        <div key={x.id} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex-1 min-w-[8rem]">{x.text}</span>
          <button type="button" className={btn} onClick={() => set(x.id, true)}>Up to me</button>
          <button type="button" className={btn} onClick={() => set(x.id, false)}>Not up to me</button>
        </div>
      ))}
      {items.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-2">
          {column('Up to me', true, 'Make a plan for these.')}
          {column('Not up to me', false, 'Practise accepting these.')}
        </div>
      )}
    </div>
  );
}

/** Śāntideva’s question: can anything be done? */
export function RemedyCheck() {
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="font-medium">Can anything be done about it?</p>
      <div className="flex gap-2">
        <button type="button" className={answer === 'yes' ? btnPrimary : btn} aria-pressed={answer === 'yes'} onClick={() => setAnswer('yes')}>Yes, something</button>
        <button type="button" className={answer === 'no' ? btnPrimary : btn} aria-pressed={answer === 'no'} onClick={() => setAnswer('no')}>No, nothing</button>
      </div>
      {answer === 'yes' && (
        <p className="p-2 rounded-md border border-border_color bg-main_background">
          Then why be upset? Write down the first step and when you’ll do it, for example “Call the clinic tomorrow at 10”, and put it where you’ll see it.
        </p>
      )}
      {answer === 'no' && (
        <p className="p-2 rounded-md border border-border_color bg-main_background">
          Then what use is being upset? Take three slow breaths, and each time you breathe out, let a little of it go.
        </p>
      )}
    </div>
  );
}
