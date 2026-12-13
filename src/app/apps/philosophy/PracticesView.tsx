import { useEffect, useMemo, useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import DropdownSelect from "@/components/DropdownSelect";
import { EMOTIONS, PRACTICES, isIndian, type Practice } from "@/utils/philosophyData";
import { SchoolLink, card, type Focus, type Nav } from "./ui";
import { BreathPacer, ControlSorter, RemedyCheck } from "./Widgets";
import PageMaker from "./PageMaker";
import { btn } from "./ui";

type Origin = 'all' | 'india';

export default function PracticesView({ focus, nav }: { focus: Focus | null; nav: Nav }) {
  const focusId = focus?.id ?? null;
  const [feeling, setFeeling] = useState('');
  const [origin, setOrigin] = useState<Origin>('all');
  const [open, setOpen] = useState<string | null>(focusId);

  useEffect(() => {
    if (!focusId) return;
    setOpen(focusId); setFeeling(''); setOrigin('all');
    setTimeout(() => document.getElementById(`practice-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => PRACTICES
    .filter(p => !feeling || p.for.includes(feeling))
    .filter(p => origin === 'all' || p.schools.some(isIndian)),
  [feeling, origin]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-70">
        {PRACTICES.length} short exercises from {new Set(PRACTICES.flatMap(p => p.schools)).size} traditions. Most take under ten minutes. Some have a tool built in.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <DropdownSelect aria-label="Filter by feeling" value={feeling} onChange={e => setFeeling(e.target.value)} wrapperClassName="w-52">
          <option value="">Any feeling</option>
          {EMOTIONS.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </DropdownSelect>
        <SlideSwitch label="Tradition" value={origin} onChange={setOrigin}
          options={[{ id: 'all', label: 'All' }, { id: 'india', label: 'From India' }]} />
        <span className="text-xs opacity-60 ml-auto">{list.length} shown</span>
      </div>
      <ul className="flex flex-col gap-2">
        {list.map(p => (
          <PracticeCard key={p.id} p={p} open={open === p.id} onToggle={() => setOpen(o => (o === p.id ? null : p.id))} nav={nav} />
        ))}
        {!list.length && <li className="text-sm opacity-60 py-4 text-center">No practice matches. Try “All”.</li>}
      </ul>
    </div>
  );
}

function PracticeCard({ p, open, onToggle, nav }: { p: Practice; open: boolean; onToggle: () => void; nav: Nav }) {
  const [page, setPage] = useState(false);
  return (
    <li id={`practice-${p.id}`} className={`${card} !p-0 scroll-mt-4 ${open ? 'border-border_active' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 p-4 text-left md:hover:bg-field_hover rounded-lg">
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-sm">{p.name}</span>
          <span className="text-xs opacity-60">
            {p.minutes} min · for {p.for.map(id => EMOTIONS.find(e => e.id === id)?.name.toLowerCase()).filter(Boolean).join(', ')}
          </span>
        </span>
        <span aria-hidden="true" className={`text-sm opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            <span className="opacity-60">From</span>
            {p.schools.map(s => <SchoolLink key={s} id={s} nav={nav} />)}
          </div>
          <p className="text-sm opacity-80 leading-relaxed">{p.why}</p>
          <ol className="flex flex-col gap-1.5 text-sm list-decimal pl-5">
            {p.steps.map(s => <li key={s} className="pl-1">{s}</li>)}
          </ol>
          {p.kind && (
            <div className="p-3 rounded-md border border-border_color bg-main_background">
              {p.kind === 'breath' ? <BreathPacer />
                : p.kind === 'control' ? <ControlSorter />
                  : <RemedyCheck />}
            </div>
          )}
          {page
            ? <PageMaker spec={{ title: p.name, subtitle: p.why, prompts: p.steps.map(text => ({ text, lines: 2 })) }} />
            : <button type="button" className={`${btn} self-start`} onClick={() => setPage(true)}>Make a journal page</button>}
        </div>
      )}
    </li>
  );
}
