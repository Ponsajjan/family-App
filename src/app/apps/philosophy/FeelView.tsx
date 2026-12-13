import { useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_LENSES, EMOTIONS, LENSES, QUADRANTS, emotionById, isIndian, practiceById, schoolById, type Lens,
} from "@/utils/philosophyData";
import PageMaker, { type PageSpec } from "./PageMaker";
import { EmotionDot, Intensity, SchoolLink, btn, btnPrimary, card, chip, type Nav } from "./ui";

/** Unpleasant feelings get the full "work through it" page; pleasant ones a lighter "savour it" page. */
const pleasant = (emotion: string) => {
  const q = emotionById(emotion)?.quadrant;
  return q === 'yellow' || q === 'green';
};

/** Builds the journal page for this feeling: a thought record, shaped by the chosen lens. */
function feelingPage(emotion: string, strength: number, lens: Lens | null): PageSpec {
  const name = emotionById(emotion)?.name ?? emotion;
  const school = lens ? schoolById(lens.school)?.name : null;
  const low = name.toLowerCase();
  if (pleasant(emotion)) {
    return {
      title: `Feeling ${low} (${strength}/10)`,
      subtitle: school ? `Through ${school}: ${lens!.idea}` : 'A page to savour a good moment.',
      prompts: [
        { text: `What brought this feeling of being ${low}?` },
        { text: 'Where do I feel it in my body?', lines: 2 },
        ...(lens ? [{ text: lens.tryThis }] : []),
        { text: 'How can I enjoy this without clinging to it?' },
      ],
    };
  }
  return {
    title: `Feeling ${low} (${strength}/10)`,
    subtitle: school ? `Through ${school}: ${lens!.idea}` : 'Epictetus: people are disturbed not by things, but by their opinions about things.',
    prompts: [
      { text: 'What happened? Just the facts, as a camera would record them.' },
      { text: 'Where do I feel it in my body?', lines: 2 },
      { text: 'What am I telling myself about it?' },
      ...(lens
        ? [{ text: lens.tryThis, note: `From ${school}` }]
        : [{ text: 'What is the evidence for that story, and against it?' }]),
      { text: 'How could I put it now, more fairly or kindly?' },
      { text: `How strong is feeling ${low} now (0–10)?`, lines: 1 },
    ],
  };
}

export default function FeelView({ nav }: { nav: Nav }) {
  const [emotion, setEmotion] = useState<string | null>(null);
  const [strength, setStrength] = useState(5);
  const [lens, setLens] = useState<string | null>(null);
  const [daily, setDaily] = useState<number | null>(null);
  const lensesRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLElement>(null);

  // Thought for today: picked on the client so the server render and the first client render match.
  useEffect(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    setDaily(day % ALL_LENSES.length);
  }, []);

  const lenses = useMemo(() => {
    if (!emotion) return [];
    // Indian traditions first: the app's special focus.
    return [...(LENSES[emotion] ?? [])].sort((a, b) => Number(isIndian(b.school)) - Number(isIndian(a.school)));
  }, [emotion]);

  const pick = (id: string) => {
    setEmotion(id);
    setLens(null);
    setTimeout(() => lensesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const choose = (school: string) => {
    setLens(l => (l === school ? null : school));
    setTimeout(() => pageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const e = emotion ? emotionById(emotion) : null;
  const chosen = lenses.find(l => l.school === lens) ?? null;
  const dailyLens = daily !== null ? ALL_LENSES[daily] : null;

  return (
    <div className="flex flex-col gap-5">
      {dailyLens && !emotion && (
        <section className={`${card} flex flex-col gap-2`} aria-label="Thought for today">
          <p className="text-xs uppercase tracking-wide opacity-60">Thought for today</p>
          <p className="text-sm leading-relaxed">{dailyLens.idea}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <SchoolLink id={dailyLens.school} nav={nav} />
            {dailyLens.practice && (
              <button type="button" className="text-xs underline opacity-80" onClick={() => nav.practice(dailyLens.practice!)}>
                Try: {practiceById(dailyLens.practice)?.name} →
              </button>
            )}
          </div>
        </section>
      )}

      {/* Step 1: the mood meter */}
      <section className={`${card} flex flex-col gap-3`}>
        <div>
          <h2 className="font-semibold">1. How are you feeling?</h2>
          <p className="text-xs opacity-70 mt-1">
            Pick the box that matches your energy and how pleasant it feels, then the word that fits best.
            Naming a feeling is the first step to working with it.
          </p>
        </div>
        <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-xs">
          <span />
          <span className="text-center opacity-60">Unpleasant</span>
          <span className="text-center opacity-60">Pleasant</span>
          {(['high', 'low'] as const).map(level => (
            <div key={level} className="contents">
              <span className="flex items-center opacity-60 [writing-mode:vertical-rl] rotate-180 justify-center">{level === 'high' ? 'High energy' : 'Low energy'}</span>
              {QUADRANTS.filter(q => (level === 'high' ? q.id === 'red' || q.id === 'yellow' : q.id === 'blue' || q.id === 'green')).map(q => (
                <fieldset key={q.id} className="flex flex-col gap-2 p-2 rounded-md border border-border_color bg-main_background">
                  <legend className="sr-only">{q.label}</legend>
                  <span aria-hidden="true" className="h-1 rounded-full" style={{ background: q.color }} />
                  <div className="flex flex-wrap gap-1.5">
                    {EMOTIONS.filter(x => x.quadrant === q.id).map(x => (
                      <button key={x.id} type="button" onClick={() => pick(x.id)} aria-pressed={emotion === x.id}
                        className={`${chip} ${emotion === x.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
                        {x.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          ))}
        </div>
        {e && (
          <div className="flex flex-col gap-3 pt-1">
            <p className="text-sm flex items-center gap-2"><EmotionDot emotion={e.id} /> <b>{e.name}</b> <span className="opacity-60">· {e.note}</span></p>
            <Intensity value={strength} onChange={setStrength} label="How strong is it?" />
            {!pleasant(e.id) && strength >= 9 && <CrisisNote strong />}
          </div>
        )}
      </section>

      {e && (
        <>
          {/* Step 2: lenses */}
          <section ref={lensesRef} className={`${card} flex flex-col gap-3 scroll-mt-4`}>
            <div>
              <h2 className="font-semibold">2. {pleasant(e.id) ? `Savour feeling ${e.name.toLowerCase()}` : 'Look at it through another lens'}</h2>
              <p className="text-xs opacity-70 mt-1">What different traditions say about feeling {e.name.toLowerCase()}. Indian traditions are listed first. Choose the one that speaks to you, and it goes into your journal page.</p>
            </div>
            <ul className="flex flex-col gap-2">
              {lenses.map(l => {
                const on = lens === l.school;
                const p = l.practice ? practiceById(l.practice) : null;
                return (
                  <li key={l.school} className={`flex flex-col gap-2 p-3 rounded-md bg-main_background ${on ? 'border-2 border-border_active' : 'border border-border_color'}`}>
                    <SchoolLink id={l.school} nav={nav} className="text-sm" />
                    <p className="text-sm leading-relaxed">{l.idea}</p>
                    <p className="text-sm"><span className="font-medium">Try: </span><span className="opacity-80">{l.tryThis}</span></p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className={on ? btnPrimary : btn} aria-pressed={on} onClick={() => choose(l.school)}>
                        {on ? 'Chosen' : 'Use this lens'}
                      </button>
                      {p && <button type="button" className="text-xs underline opacity-80" onClick={() => nav.practice(p.id)}>Practice: {p.name} →</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Step 3: a page for the user's own journal */}
          <section ref={pageRef} className={`${card} flex flex-col gap-3 scroll-mt-4`}>
            <div>
              <h2 className="font-semibold">3. Write it out</h2>
              <p className="text-xs opacity-70 mt-1">
                A page made for this moment{chosen ? `, shaped by ${schoolById(chosen.school)?.name}` : ''}. Copy it into your notebook or notes app and write your answers there.
                {' '}<button type="button" className="underline" onClick={() => nav.method('thought-record')}>More ways to journal →</button>
              </p>
            </div>
            <PageMaker spec={feelingPage(e.id, strength, chosen)} />
            <div className="flex justify-end">
              <button type="button" className={btn} onClick={() => { setEmotion(null); setLens(null); setStrength(5); }}>Start again</button>
            </div>
          </section>
        </>
      )}

      <CrisisNote />
    </div>
  );
}

function CrisisNote({ strong }: { strong?: boolean }) {
  return (
    <p className={strong ? 'text-sm p-3 rounded-md border-2 border-border_active' : 'text-xs opacity-60 text-center'}>
      {strong ? 'That’s very strong. ' : ''}
      These ideas can help with everyday feelings but are not a replacement for care. If you feel unsafe or overwhelmed, please talk to someone you trust,
      or call Tele-MANAS on <a href="tel:14416" className="underline">14416</a> (India, free, 24×7) or your local helpline.
    </p>
  );
}
