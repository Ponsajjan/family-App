'use client'

import { useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import { ChangeCurve, Circumplex, FlowChart, PlutchikWheel, WindowOfTolerance, YerkesDodson } from "./emotions";
import { Attachment, BigFive, Enneagram, Johari, MyersBriggs, Temperaments } from "./personality";
import { Circles, Ikigai, Maslow, Zones } from "./growth";
import { ConflictModes, DramaTriangle } from "./relations";
import { AngerIceberg, AtlasOfEmotions, FeelingsNeeds, FeelingsWheel, GenevaWheel, WheelOfLife } from "./wheels";
import { card } from "./ui";

type Category = 'emotions' | 'wheels' | 'personality' | 'growth' | 'relations';

const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'emotions', label: 'Emotions & moods' },
  { id: 'wheels', label: 'Emotion wheels' },
  { id: 'personality', label: 'Personality' },
  { id: 'growth', label: 'Motivation & growth' },
  { id: 'relations', label: 'Relationships & conflict' },
];

/** Evidence level, shown on every card so popular-but-weak models are clearly marked. */
type Evidence = 'strong' | 'moderate' | 'tool' | 'weak';
const EVIDENCE: Record<Evidence, string> = {
  strong: 'Well researched', moderate: 'Some research support', tool: 'Thinking tool', weak: 'Popular, weak evidence',
};

const CHARTS: { id: string; name: string; category: Category; by: string; blurb: string; evidence: Evidence; View: () => React.ReactElement }[] = [
  { id: 'flow', name: 'Flow channels', category: 'emotions', by: 'Csikszentmihalyi, Massimini & Carli', blurb: 'How skill and challenge decide whether you feel bored, anxious or in flow.', evidence: 'strong', View: FlowChart },
  { id: 'plutchik', name: 'Wheel of emotions', category: 'wheels', by: 'Robert Plutchik, 1980', blurb: 'Eight basic emotions, their intensities, opposites and mixes.', evidence: 'moderate', View: PlutchikWheel },
  { id: 'feelings', name: 'Feelings wheel', category: 'wheels', by: 'Shaver et al. 1987 · Parrott 2001', blurb: 'Six core feelings in the middle and more than 100 precise words around them.', evidence: 'moderate', View: FeelingsWheel },
  { id: 'geneva', name: 'Geneva emotion wheel', category: 'wheels', by: 'Klaus Scherer, 2005', blurb: '20 emotion families, each with five intensities, on pleasant and in-control axes.', evidence: 'moderate', View: GenevaWheel },
  { id: 'atlas', name: 'Atlas of emotions', category: 'wheels', by: 'Paul & Eve Ekman, 2016', blurb: 'Five universal emotions, from mild to extreme, with triggers and responses.', evidence: 'moderate', View: AtlasOfEmotions },
  { id: 'iceberg', name: 'Anger iceberg', category: 'wheels', by: 'Gottman Institute', blurb: 'Anger is the tip; find the hurt, fear or tiredness underneath.', evidence: 'tool', View: AngerIceberg },
  { id: 'nvc', name: 'Feelings and needs', category: 'wheels', by: 'Marshall Rosenberg (NVC)', blurb: 'Feelings when needs are met or not, and a four-part sentence to say it kindly.', evidence: 'tool', View: FeelingsNeeds },
  { id: 'circumplex', name: 'Mood map (circumplex)', category: 'emotions', by: 'James Russell, 1980', blurb: 'Any mood as two numbers: how pleasant, and how much energy.', evidence: 'strong', View: Circumplex },
  { id: 'yerkes', name: 'Stress and performance curve', category: 'emotions', by: 'Yerkes & Dodson, 1908', blurb: 'Why a little pressure helps and too much makes you worse.', evidence: 'moderate', View: YerkesDodson },
  { id: 'window', name: 'Window of tolerance', category: 'emotions', by: 'Daniel Siegel, 1999', blurb: 'The zone where you can think and feel at once, and how to get back to it.', evidence: 'tool', View: WindowOfTolerance },
  { id: 'change', name: 'Change curve', category: 'emotions', by: 'After Kübler-Ross, 1969', blurb: 'The ups and downs people go through after a loss or a big change.', evidence: 'weak', View: ChangeCurve },
  { id: 'big5', name: 'Big Five (OCEAN)', category: 'personality', by: 'Goldberg, Costa & McCrae', blurb: 'The five traits personality research keeps finding.', evidence: 'strong', View: BigFive },
  { id: 'temperaments', name: 'Four temperaments', category: 'personality', by: 'Hippocrates → Hans Eysenck', blurb: 'Sanguine, choleric, melancholic and phlegmatic on two real dimensions.', evidence: 'moderate', View: Temperaments },
  { id: 'johari', name: 'Johari window', category: 'personality', by: 'Luft & Ingham, 1955', blurb: 'What you and others know about you, and how sharing and feedback change it.', evidence: 'tool', View: Johari },
  { id: 'attachment', name: 'Attachment styles', category: 'personality', by: 'Bowlby, Ainsworth, Bartholomew', blurb: 'How you handle closeness and dependence in relationships.', evidence: 'strong', View: Attachment },
  { id: 'enneagram', name: 'Enneagram', category: 'personality', by: 'Ichazo, Naranjo, Riso & Hudson', blurb: 'Nine types built around core desires and fears.', evidence: 'weak', View: Enneagram },
  { id: 'mbti', name: 'Myers–Briggs types', category: 'personality', by: 'Briggs & Myers, after Jung', blurb: 'Sixteen four-letter types from four either/or preferences.', evidence: 'weak', View: MyersBriggs },
  { id: 'maslow', name: 'Hierarchy of needs', category: 'growth', by: 'Abraham Maslow, 1943', blurb: 'From food and safety up to belonging, esteem and growth.', evidence: 'moderate', View: Maslow },
  { id: 'ikigai', name: 'Ikigai', category: 'growth', by: 'Zuzunaga, Marc Winn', blurb: 'Where what you love, are good at, are paid for and the world needs meet.', evidence: 'tool', View: Ikigai },
  { id: 'zones', name: 'Comfort, learning, panic', category: 'growth', by: 'Tom Senninger, 2000', blurb: 'Why growth happens at the edge of your comfort zone.', evidence: 'tool', View: Zones },
  { id: 'life', name: 'Wheel of life', category: 'growth', by: 'Paul J. Meyer, 1960s', blurb: 'Score eight areas of life and see how round your wheel is.', evidence: 'tool', View: WheelOfLife },
  { id: 'circles', name: 'Circles of control', category: 'growth', by: 'Stephen Covey, 1989', blurb: 'Sort worries into what you control, influence, or only care about.', evidence: 'tool', View: Circles },
  { id: 'conflict', name: 'Conflict modes', category: 'relations', by: 'Thomas & Kilmann, 1974', blurb: 'Five ways to handle disagreement, and when each one helps.', evidence: 'moderate', View: ConflictModes },
  { id: 'drama', name: 'Drama triangle', category: 'relations', by: 'Stephen Karpman, 1968', blurb: 'Victim, rescuer, persecutor, and the healthier roles that replace them.', evidence: 'tool', View: DramaTriangle },
];

/** Charts in the order the gallery shows them, for the previous / next links. */
const ORDERED = CATEGORIES.flatMap(c => CHARTS.filter(x => x.category === c.id));

export default function MindChartsPage() {
  const [open, setOpen] = useState<string | null>(null);
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [query, setQuery] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const toTop = () => { scroller.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); };

  const q = query.trim().toLowerCase();
  const list = useMemo(() => CHARTS.filter(c => (cat === 'all' || c.category === cat) && (!q || `${c.name} ${c.by} ${c.blurb}`.toLowerCase().includes(q))), [cat, q]);
  const chart = CHARTS.find(c => c.id === open);

  const show = (id: string | null) => { setOpen(id); toTop(); };

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">
          {chart ? (
            <>
              <BackLink onClick={() => show(null)} label="All charts" className="-mb-3" />
              <header className="flex flex-col gap-1">
                <p className="text-xs uppercase tracking-wide opacity-60">{CATEGORIES.find(c => c.id === chart.category)?.label}</p>
                <h1 className="text-2xl font-semibold">{chart.name}</h1>
                <p className="text-sm opacity-70">{chart.blurb} <span className="opacity-80">· {chart.by}</span></p>
              </header>
              <chart.View key={chart.id} />
              <nav className="flex justify-between gap-2 text-sm" aria-label="More charts">
                {(() => {
                  const i = ORDERED.indexOf(chart), prev = ORDERED[i - 1], next = ORDERED[i + 1];
                  return <>
                    {prev ? <button type="button" className="underline text-left" onClick={() => show(prev.id)}>← {prev.name}</button> : <span />}
                    {next ? <button type="button" className="underline text-right" onClick={() => show(next.id)}>{next.name} →</button> : <span />}
                  </>;
                })()}
              </nav>
            </>
          ) : (
            <>
              <BackLink href="/apps" label="Apps" className="-mb-3" />
              <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold">Mind Charts</h1>
                <p className="text-sm opacity-70">
                  {CHARTS.length} well-known diagrams for understanding emotions, moods, personality and relationships. Each one is interactive: place yourself on it and see what it suggests.
                </p>
              </header>
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search charts"
                aria-label="Search charts" className="w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active" />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
                {[{ id: 'all' as const, label: 'All' }, ...CATEGORIES].map(c => (
                  <button key={c.id} type="button" onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
                    className={`px-2.5 py-1 text-xs rounded-full border ${cat === c.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
                    {c.label}
                  </button>
                ))}
              </div>
              {CATEGORIES.filter(c => list.some(x => x.category === c.id)).map(c => (
                <section key={c.id} className="flex flex-col gap-2">
                  <h2 className="font-semibold">{c.label}</h2>
                  <ul className="grid sm:grid-cols-2 gap-2">
                    {list.filter(x => x.category === c.id).map(x => (
                      <li key={x.id}>
                        <button type="button" onClick={() => show(x.id)}
                          className={`${card} !p-3 w-full h-full text-left flex flex-col gap-1 md:hover:bg-field_hover focus-visible:border-border_active`}>
                          <span className="font-semibold text-sm">{x.name}</span>
                          <span className="text-xs opacity-60">{x.by}</span>
                          <span className="text-sm opacity-85 leading-snug">{x.blurb}</span>
                          <span className={`mt-1 self-start px-2 py-0.5 text-[0.7rem] rounded-full border ${x.evidence === 'weak' ? 'border-dashed border-border_active' : 'border-border_color'}`}>
                            {EVIDENCE[x.evidence]}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {!list.length && <p className="text-sm opacity-60 text-center py-4">No chart matches “{query}”.</p>}
              <p className="text-xs text-center opacity-60">For self-understanding, not diagnosis. Nothing you enter is saved.</p>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
