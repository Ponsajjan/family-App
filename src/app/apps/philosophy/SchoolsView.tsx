import { useEffect, useMemo, useState } from "react";
import { INDIAN_GROUPS, REGIONS, SCHOOLS, practiceById, type RegionId, type School } from "@/utils/philosophyData";
import { IndiaBadge, card, chip, field, type Focus, type Nav } from "./ui";

const INDIA_LINKS = [
  'Buddhism travelled from India to Sri Lanka, Tibet, China, Korea, Japan and South-East Asia, becoming Zen, Tibetan and Theravāda traditions.',
  'Pyrrho, founder of Greek Scepticism, went to India with Alexander and is said to have learned from Indian ascetics.',
  'Schopenhauer read the Upaniṣads every night; Emerson and Thoreau read the Bhagavad Gītā.',
  'Gandhi’s satyāgraha shaped Martin Luther King Jr. and civil rights movements worldwide.',
  'Modern mindfulness therapy is adapted from Buddhist vipassanā; yoga is practised all over the world.',
];

export default function SchoolsView({ focus, nav }: { focus: Focus | null; nav: Nav }) {
  const [region, setRegion] = useState<RegionId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(focus?.id ?? null);

  useEffect(() => {
    if (!focus) return;
    setOpen(focus.id); setRegion('all'); setQuery('');
    setTimeout(() => document.getElementById(`school-${focus.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [focus]);

  const q = query.trim().toLowerCase();
  const matches = useMemo(() => SCHOOLS.filter(s =>
    (region === 'all' || s.region === region) &&
    (!q || [s.name, s.native, s.people, s.core, s.texts].some(t => t?.toLowerCase().includes(q)))),
  [region, q]);

  const indian = matches.filter(s => s.region === 'india');
  const others = REGIONS.filter(r => r.id !== 'india')
    .map(r => ({ ...r, list: matches.filter(s => s.region === r.id) }))
    .filter(r => r.list.length);

  const toggle = (id: string) => setOpen(o => (o === id ? null : id));
  const indiaCount = SCHOOLS.filter(s => s.region === 'india').length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-70">
        {SCHOOLS.length} schools and thinkers, {indiaCount} of them from India. Tap one for what it says about difficult feelings.
      </p>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} className={field}
        placeholder="Search a school, thinker or text" aria-label="Search schools" />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Region">
        {[{ id: 'all' as const, label: 'All' }, ...REGIONS].map(r => (
          <button key={r.id} type="button" onClick={() => setRegion(r.id)} aria-pressed={region === r.id}
            className={`${chip} ${region === r.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
            {r.label}
          </button>
        ))}
      </div>

      {indian.length > 0 && (
        <section className="flex flex-col gap-4 p-4 rounded-lg border-2 border-border_active">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold flex items-center gap-2">Indian philosophy <IndiaBadge /></h2>
            <p className="text-sm opacity-80 leading-relaxed">
              Indian thought calls philosophy <i>darśana</i>, “a way of seeing”. Almost every school starts from the same question: why do we suffer, and how can we be free (<i>mokṣa</i>)?
              That makes it unusually practical for working with emotions.
            </p>
          </div>
          {INDIAN_GROUPS.map(g => {
            const list = indian.filter(s => s.group === g.id);
            if (!list.length) return null;
            return (
              <div key={g.id} className="flex flex-col gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{g.label}</h3>
                  <p className="text-xs opacity-60">{g.note}</p>
                </div>
                <ul className="flex flex-col gap-2">
                  {list.map(s => <SchoolCard key={s.id} s={s} open={open === s.id} onToggle={() => toggle(s.id)} nav={nav} />)}
                </ul>
              </div>
            );
          })}
          {!q && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">How Indian ideas travelled</summary>
              <ul className="mt-2 flex flex-col gap-1.5 list-disc pl-5 opacity-80">
                {INDIA_LINKS.map(t => <li key={t}>{t}</li>)}
              </ul>
            </details>
          )}
        </section>
      )}

      {others.map(r => (
        <section key={r.id} className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">{r.label}</h2>
          <ul className="flex flex-col gap-2">
            {r.list.map(s => <SchoolCard key={s.id} s={s} open={open === s.id} onToggle={() => toggle(s.id)} nav={nav} />)}
          </ul>
        </section>
      ))}

      {!matches.length && <p className="text-sm opacity-60 text-center py-4">Nothing matches “{query}”.</p>}
    </div>
  );
}

function SchoolCard({ s, open, onToggle, nav }: { s: School; open: boolean; onToggle: () => void; nav: Nav }) {
  return (
    <li id={`school-${s.id}`} className={`${card} !p-0 scroll-mt-4 ${open ? 'border-border_active' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="w-full flex items-start justify-between gap-3 p-3 text-left md:hover:bg-field_hover rounded-lg">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm">
            <span className="font-semibold">{s.name}</span>
            {s.native && <span className="opacity-60"> · {s.native}</span>}
          </span>
          <span className="text-xs opacity-60">{s.era}</span>
          {!open && <span className="text-xs opacity-80 mt-1 line-clamp-2">{s.core}</span>}
        </span>
        <span aria-hidden="true" className={`text-sm opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {open && (
        <div className="flex flex-col gap-2.5 px-3 pb-3 text-sm">
          <p className="leading-relaxed">{s.core}</p>
          <div className="p-2.5 rounded-md bg-main_background border border-border_color">
            <p className="text-xs font-semibold mb-1">For difficult feelings</p>
            <p className="leading-relaxed">{s.feelings}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="opacity-60">Key people</dt><dd>{s.people}</dd>
            {s.texts && <><dt className="opacity-60">Key texts</dt><dd>{s.texts}</dd></>}
          </dl>
          {s.practices?.length ? (
            <div className="flex flex-wrap gap-2">
              {s.practices.map(id => {
                const p = practiceById(id);
                return p && (
                  <button key={id} type="button" onClick={() => nav.practice(id)}
                    className="px-2.5 py-1 text-xs rounded-md border border-border_color bg-main_background md:hover:bg-field_hover">
                    Try: {p.name} →
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      )}
    </li>
  );
}
