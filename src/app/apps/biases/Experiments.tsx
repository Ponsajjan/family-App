'use client'

import { useEffect, useMemo, useState } from "react";
import { getBias } from "@/utils/biasUtils";
import { btn, btnPrimary, card, chip, field, Choice, ResultBars, Reveal } from "./ui";

export type Experiment = {
  id: string;
  title: string;
  teaser: string;
  /** Biases this experiment demonstrates (first one is the main one). */
  biases: number[];
  minutes: number;
  Component: () => React.ReactElement;
};

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

// ---------- 1. Confirmation bias: the 2-4-6 task ----------

function Wason246() {
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState('');
  const [tests, setTests] = useState<{ t: number[]; ok: boolean }[]>([{ t: [2, 4, 6], ok: true }]);
  const [guess, setGuess] = useState<number | null>(null);
  const rule = (t: number[]) => t[0] < t[1] && t[1] < t[2];
  const RULES = [
    "Even numbers going up by 2",
    "Numbers going up by the same amount each time",
    "Any three numbers in increasing order",
    "The third number is the sum of the first two",
  ];
  const CORRECT = 2;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = [a, b, c].map(Number);
    if ([a, b, c].some(x => x.trim() === '') || t.some(n => !Number.isFinite(n))) return;
    setTests(ts => [...ts, { t, ok: rule(t) }]);
    setA(''); setB(''); setC('');
  };
  const noCount = tests.filter(x => !x.ok).length;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        I have a secret rule for sequences of three numbers. <b>2, 4, 6</b> follows the rule.
        Test your own sequences: I will say whether each one fits. When you are confident, pick the rule.
      </p>
      <form onSubmit={submit} className="flex gap-2 items-end">
        {[[a, setA], [b, setB], [c, setC]].map(([v, set], i) => (
          <input key={i} inputMode="decimal" aria-label={`Number ${i + 1}`} value={v as string}
            onChange={e => (set as (s: string) => void)(e.target.value)} className={`${field} text-center`} disabled={guess !== null} />
        ))}
        <button type="submit" className={btnPrimary} disabled={guess !== null}>Test</button>
      </form>
      <ul className="flex flex-col gap-1" aria-label="Your tests">
        {tests.map((x, i) => (
          <li key={i} className="flex justify-between text-sm px-3 py-1.5 rounded border border-border_color bg-main_background">
            <span className="tabular-nums">{x.t.join(', ')}</span>
            <span className={x.ok ? 'text-green-600' : 'text-red-600'}>{x.ok ? '✓ Fits' : '✗ Does not fit'}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">What is the rule?</p>
        {RULES.map((r, i) => (
          <Choice key={r} onClick={() => setGuess(i)} selected={guess === i} disabled={guess !== null || tests.length < 2}
            state={guess === null ? null : i === CORRECT ? 'right' : guess === i ? 'wrong' : null}>{r}</Choice>
        ))}
        {tests.length < 2 && <p className="text-xs opacity-60">Test at least one sequence first.</p>}
      </div>
      {guess !== null && (
        <Reveal title={guess === CORRECT ? 'Correct: any increasing sequence fits.' : 'The rule was simply: any three numbers in increasing order.'}>
          <p>
            You ran {tests.length - 1} test{tests.length === 2 ? '' : 's'} and {noCount === 0 ? <b>none of them</b> : <b>{noCount}</b>} got
            a &ldquo;does not fit&rdquo; answer.
            {noCount === 0 && ' Every test was one you expected to pass, so it could only confirm your idea, never disprove it.'}
          </p>
          <p>
            In Peter Wason&apos;s 1960 study, most people tested sequences like 8, 10, 12 that matched their guess. Only about 1 in 5
            announced the right rule at the first try. The fastest way to the truth is to test sequences you expect to <i>fail</i>,
            such as 6, 4, 2 or 1, 2, 50.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 2. Anchoring: quick multiplication ----------

function AnchoringEstimate() {
  const [order] = useState<'up' | 'down'>(() => (Math.random() < 0.5 ? 'up' : 'down'));
  const [phase, setPhase] = useState<'intro' | 'show' | 'answer' | 'done'>('intro');
  const [left, setLeft] = useState(5);
  const [value, setValue] = useState('');
  useEffect(() => {
    if (phase !== 'show') return;
    if (left <= 0) { setPhase('answer'); return; }
    const id = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, left]);
  const expr = order === 'up' ? '1 × 2 × 3 × 4 × 5 × 6 × 7 × 8' : '8 × 7 × 6 × 5 × 4 × 3 × 2 × 1';
  const other = order === 'up' ? '8 × 7 × 6 × … × 1' : '1 × 2 × 3 × … × 8';
  const guess = Number(value.replace(/[^\d.]/g, ''));
  return (
    <div className="flex flex-col gap-4">
      {phase === 'intro' && <>
        <p className="text-sm leading-relaxed">You will see a multiplication for <b>5 seconds</b>. Don&apos;t calculate: just estimate the answer.</p>
        <button className={`${btnPrimary} self-start`} onClick={() => setPhase('show')}>Show me</button>
      </>}
      {phase === 'show' && (
        <div className="flex flex-col items-center gap-2 py-4">
          <p className="text-xl md:text-2xl font-semibold tabular-nums text-center">{expr}</p>
          <p className="text-sm opacity-60" aria-live="polite">{left}s</p>
        </div>
      )}
      {phase === 'answer' && (
        <form className="flex flex-col gap-2" onSubmit={e => { e.preventDefault(); if (guess > 0) setPhase('done'); }}>
          <label htmlFor="anchor-est" className="text-sm font-medium">Your quick estimate</label>
          <div className="flex gap-2">
            <input id="anchor-est" inputMode="numeric" autoFocus value={value} onChange={e => setValue(e.target.value)} className={field} />
            <button type="submit" className={btnPrimary} disabled={!(guess > 0)}>Reveal</button>
          </div>
        </form>
      )}
      {phase === 'done' && (
        <Reveal title={`The answer is 40,320. You guessed ${guess.toLocaleString('en-IN')}.`}>
          <p>
            You saw it {order === 'up' ? <b>starting with small numbers</b> : <b>starting with big numbers</b>}. In Tversky and
            Kahneman&apos;s 1974 study, people who saw 8 × 7 × 6… guessed a median of <b>2,250</b>; people who saw 1 × 2 × 3…
            guessed just <b>512</b>. Same sum, but the first few numbers became an anchor.
          </p>
          <p>Both groups were far too low, because people adjust upward from the anchor too little. Try it on a friend with {other}.</p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 3. Framing: the disease problem ----------

function FramingDisease() {
  const [frame] = useState<'gain' | 'loss'>(() => (Math.random() < 0.5 ? 'gain' : 'loss'));
  const [pick, setPick] = useState<0 | 1 | null>(null);
  const opts = frame === 'gain'
    ? ["Plan A: 200 people will be saved.", "Plan B: a 1-in-3 chance that all 600 are saved, and a 2-in-3 chance that no one is saved."]
    : ["Plan A: 400 people will die.", "Plan B: a 1-in-3 chance that nobody dies, and a 2-in-3 chance that all 600 die."];
  const otherOpts = frame === 'gain'
    ? ["“400 people will die”", "“1-in-3 chance nobody dies, 2-in-3 chance all 600 die”"]
    : ["“200 people will be saved”", "“1-in-3 chance all 600 are saved, 2-in-3 chance no one is saved”"];
  const study = frame === 'gain' ? [72, 28] : [22, 78];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        A town is preparing for an outbreak of a disease that is expected to kill <b>600 people</b>. Two plans have been
        proposed. Which would you choose?
      </p>
      <div className="flex flex-col gap-2">
        {opts.map((o, i) => <Choice key={o} onClick={() => setPick(i as 0 | 1)} selected={pick === i} disabled={pick !== null}>{o}</Choice>)}
      </div>
      {pick !== null && (
        <Reveal title="Here is the trick: you saw only one of two versions.">
          <ResultBars caption="What people chose with your wording (Tversky & Kahneman, 1981)"
            rows={[{ label: 'Plan A (sure thing)', value: study[0], mine: pick === 0 }, { label: 'Plan B (gamble)', value: study[1], mine: pick === 1 }]} />
          <p>
            Other people saw the same plans described as {otherOpts[0]} and {otherOpts[1]}. The outcomes are identical: 200 saved
            means 400 die. Yet when the plans are described in terms of <b>lives saved</b>, most people pick the safe plan. When they are
            described in terms of <b>deaths</b>, most gamble.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 4. Decoy effect: subscription plans ----------

function DecoyPlans() {
  const [pick, setPick] = useState<number | null>(null);
  const plans = [
    { name: 'Digital only', price: 590, desc: 'Full website and app access' },
    { name: 'Print only', price: 1250, desc: 'Printed magazine delivered weekly' },
    { name: 'Print + Digital', price: 1250, desc: 'Printed magazine and full digital access' },
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">You want to subscribe to a news magazine for a year. Which plan would you buy?</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {plans.map((p, i) => (
          <Choice key={p.name} onClick={() => setPick(i)} selected={pick === i} disabled={pick !== null}>
            <span className="block font-semibold">{p.name}</span>
            <span className="block text-lg font-semibold">{inr(p.price)}<span className="text-xs font-normal opacity-60">/yr</span></span>
            <span className="block text-xs opacity-70">{p.desc}</span>
          </Choice>
        ))}
      </div>
      {pick !== null && (
        <Reveal title="Nobody wants “Print only”. That is the point.">
          <p>
            &ldquo;Print only&rdquo; costs the same as &ldquo;Print + Digital&rdquo;, so it is a <b>decoy</b>: it exists to make the bundle look like a bargain.
            When Dan Ariely tested the real version of this offer on students:
          </p>
          <ResultBars caption="With the decoy" rows={[
            { label: 'Digital only', value: 16, mine: pick === 0 }, { label: 'Print only', value: 0, mine: pick === 1 }, { label: 'Print + Digital', value: 84, mine: pick === 2 },
          ]} />
          <ResultBars caption="Same two plans, decoy removed" rows={[
            { label: 'Digital only', value: 68 }, { label: 'Print + Digital', value: 32 },
          ]} />
          <p>An option nobody chose changed what most people bought.</p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 5. Gambler's fallacy: coin streaks ----------

function CoinStreaks() {
  const [pick, setPick] = useState<number | null>(null);
  const [sim, setSim] = useState<{ streaks: number; heads: number } | null>(null);
  const simulate = () => {
    let run = 0, streaks = 0, heads = 0;
    for (let i = 0; i < 1_000_000; i++) {
      const h = Math.random() < 0.5;
      if (run >= 5) { streaks++; if (h) heads++; }
      run = h ? run + 1 : 0;
    }
    setSim({ streaks, heads });
  };
  const OPTIONS = ['Heads is more likely (it is on a streak)', 'Tails is more likely (it is due)', 'Both are equally likely'];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">A fair coin has just landed:</p>
      <p className="flex gap-1.5 justify-center" aria-label="Heads five times">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className="w-10 h-10 rounded-full border-2 border-border_active flex items-center justify-center font-semibold bg-main_background">H</span>
        ))}
        <span className="w-10 h-10 rounded-full border-2 border-dashed border-border_color flex items-center justify-center opacity-60">?</span>
      </p>
      <p className="text-sm">What about the next flip?</p>
      <div className="flex flex-col gap-2">
        {OPTIONS.map((o, i) => <Choice key={o} onClick={() => setPick(i)} selected={pick === i} disabled={pick !== null}
          state={pick === null ? null : i === 2 ? 'right' : pick === i ? 'wrong' : null}>{o}</Choice>)}
      </div>
      {pick !== null && (
        <Reveal title={pick === 2 ? 'Right: 50/50, every time.' : 'It is still exactly 50/50.'}>
          <p>
            A coin has no memory. Expecting tails because it is &ldquo;due&rdquo; is the <b>gambler&apos;s fallacy</b>; expecting heads because it is
            &ldquo;hot&rdquo; is the <b>hot-hand fallacy</b>. Don&apos;t take my word for it: flip a million virtual coins and look at what came right after every run of 5 heads.
          </p>
          <button className={`${btn} self-start`} onClick={simulate}>{sim ? 'Flip a million again' : 'Flip a million coins'}</button>
          {sim && (
            <ResultBars caption={`In 1,000,000 flips, the coin had just landed 5+ heads in a row ${sim.streaks.toLocaleString('en-IN')} times`} rows={[
              { label: 'Next flip was heads', value: Math.round((sim.heads / sim.streaks) * 1000) / 10 },
              { label: 'Next flip was tails', value: Math.round((1 - sim.heads / sim.streaks) * 1000) / 10 },
            ]} />
          )}
        </Reveal>
      )}
    </div>
  );
}

// ---------- 6. Conjunction fallacy: Linda ----------

function LindaProblem() {
  const [pick, setPick] = useState<number | null>(null);
  const opts = ['Linda is a bank teller.', 'Linda is a bank teller and is active in the women’s rights movement.'];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        Linda is 31, single, outspoken and very bright. She studied philosophy. As a student she was deeply concerned with
        discrimination and social justice, and took part in protests. <b>Which is more probable?</b>
      </p>
      <div className="flex flex-col gap-2">
        {opts.map((o, i) => <Choice key={o} onClick={() => setPick(i)} selected={pick === i} disabled={pick !== null}
          state={pick === null ? null : i === 0 ? 'right' : pick === i ? 'wrong' : null}>{o}</Choice>)}
      </div>
      {pick !== null && (
        <Reveal title={pick === 0 ? 'Correct, and you beat most people.' : 'Option 1 must be more probable.'}>
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 120 80" className="w-32 shrink-0" role="img" aria-label="A small circle for feminist bank tellers inside a larger circle for all bank tellers">
              <ellipse cx="60" cy="40" rx="56" ry="36" fill="none" stroke="currentColor" strokeWidth="2" />
              <ellipse cx="74" cy="46" rx="22" ry="16" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
              <text x="20" y="30" fontSize="9" fill="currentColor">bank tellers</text>
              <text x="60" y="49" fontSize="7" fill="currentColor">+ activist</text>
            </svg>
            <p>Every feminist bank teller is also a bank teller, so adding a detail can only make a statement <i>less</i> likely, never more.</p>
          </div>
          <p>Yet in Tversky and Kahneman&apos;s 1983 study about 85% of people chose option 2, because the detailed story fits the description better. This is the <b>conjunction fallacy</b>, driven by the representativeness heuristic.</p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 7. Base rate neglect: medical test ----------

function BaseRateTest() {
  const [guess, setGuess] = useState(50);
  const [done, setDone] = useState(false);
  // 1000 people: 10 sick (9 test positive, 1 missed); 990 healthy (89 false positives).
  const dots = useMemo(() => {
    const d: ('tp' | 'fn' | 'fp' | 'tn')[] = [];
    for (let i = 0; i < 9; i++) d.push('tp');
    d.push('fn');
    for (let i = 0; i < 89; i++) d.push('fp');
    for (let i = 0; i < 901; i++) d.push('tn');
    return d;
  }, []);
  const style: Record<string, string> = {
    tp: 'bg-accent_color_hover',
    fn: 'border border-border_active',
    fp: 'bg-red-600',
    tn: 'bg-field_hover',
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        A disease affects <b>1% of people</b>. A screening test detects <b>90%</b> of people who have it, but also wrongly
        flags <b>9%</b> of healthy people. You test positive. <b>How likely is it that you actually have the disease?</b>
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="br" className="text-sm flex justify-between"><span>Your estimate</span><span className="font-semibold tabular-nums">{guess}%</span></label>
        <input id="br" type="range" min={0} max={100} value={guess} onChange={e => setGuess(Number(e.target.value))} disabled={done} className="w-full accent-current" />
      </div>
      {!done && <button className={`${btnPrimary} self-start`} onClick={() => setDone(true)}>Reveal</button>}
      {done && (
        <Reveal title={`About 9%: only 1 in 11 positives is really ill. You said ${guess}%.`}>
          <p>Picture 1,000 people taking the test:</p>
          <div className="grid gap-[2px] w-full max-w-md" style={{ gridTemplateColumns: 'repeat(40, minmax(0, 1fr))' }} role="img"
            aria-label="1000 squares: 9 sick people who test positive, 1 sick person missed, 89 healthy people who test positive, 901 healthy people who test negative">
            {dots.map((k, i) => <span key={i} className={`aspect-square rounded-[1px] ${style[k]}`} />)}
          </div>
          <ul className="flex flex-col gap-1 text-xs">
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] bg-accent_color_hover" /> 9 sick people who test positive</li>
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] bg-red-600" /> 89 healthy people who test positive (false alarms)</li>
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] border border-border_active" /> 1 sick person the test misses</li>
            <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] bg-field_hover" /> 901 healthy people who test negative</li>
          </ul>
          <p>
            98 people test positive, and only 9 of them are sick: 9 ÷ 98 ≈ 9%. Because the disease is rare (the <b>base rate</b>),
            false alarms from the large healthy group outnumber the true cases. When Gerd Gigerenzer gave this problem to doctors,
            many answered around 90%.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 8. Overconfidence: 90% ranges ----------

const CALIBRATION = [
  { q: 'Height of Mount Everest', unit: 'metres', a: 8849 },
  { q: 'Average distance from Earth to the Moon', unit: 'km', a: 384400 },
  { q: 'Number of bones in an adult human body', unit: 'bones', a: 206 },
  { q: 'Number of member countries of the United Nations', unit: 'countries', a: 193 },
  { q: 'Year of Gandhi’s Salt March to Dandi', unit: 'year', a: 1930 },
  { q: 'Number of keys on a standard piano', unit: 'keys', a: 88 },
  { q: 'Speed of sound in air at 20 °C', unit: 'metres per second', a: 343 },
  { q: 'Diameter of the Earth', unit: 'km', a: 12742 },
  { q: 'Population of India in the 2011 census', unit: 'million people', a: 1211 },
  { q: 'Length of the river Ganga', unit: 'km', a: 2525 },
];

function CalibrationQuiz() {
  const [ranges, setRanges] = useState(CALIBRATION.map(() => ({ lo: '', hi: '' })));
  const [done, setDone] = useState(false);
  const num = (s: string) => Number(s.replace(/,/g, ''));
  const complete = ranges.every(r => r.lo !== '' && r.hi !== '' && num(r.lo) <= num(r.hi));
  const hits = ranges.filter((r, i) => num(r.lo) <= CALIBRATION[i].a && CALIBRATION[i].a <= num(r.hi)).length;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        For each question, give a <b>low and high number</b> so that you are <b>90% sure</b> the true answer lies between them.
        Don&apos;t look anything up. If you are well calibrated you should catch about 9 of 10.
      </p>
      <ol className="flex flex-col gap-3">
        {CALIBRATION.map((c, i) => {
          const r = ranges[i];
          const hit = done && num(r.lo) <= c.a && c.a <= num(r.hi);
          return (
            <li key={c.q} className="flex flex-col gap-1">
              <span className="text-sm">{i + 1}. {c.q} <span className="opacity-60">({c.unit})</span></span>
              <div className="flex gap-2 items-center">
                <input aria-label={`${c.q}: low`} inputMode="decimal" placeholder="Low" value={r.lo} disabled={done} className={field}
                  onChange={e => setRanges(rs => rs.map((x, k) => (k === i ? { ...x, lo: e.target.value } : x)))} />
                <span className="opacity-60">to</span>
                <input aria-label={`${c.q}: high`} inputMode="decimal" placeholder="High" value={r.hi} disabled={done} className={field}
                  onChange={e => setRanges(rs => rs.map((x, k) => (k === i ? { ...x, hi: e.target.value } : x)))} />
              </div>
              {done && <span className={`text-xs ${hit ? 'text-green-600' : 'text-red-600'}`}>{hit ? '✓' : '✗'} Answer: {c.a.toLocaleString('en-IN')}</span>}
            </li>
          );
        })}
      </ol>
      {!done && <button className={`${btnPrimary} self-start`} disabled={!complete} onClick={() => setDone(true)}>Check my ranges</button>}
      {!done && !complete && <p className="text-xs opacity-60 -mt-2">Fill every range (low must not be above high).</p>}
      {done && (
        <Reveal title={`Your ranges caught ${hits} of 10. A 90% range should catch about 9.`}>
          <p>
            {hits >= 8 ? 'Well calibrated: your ranges were honest about your uncertainty. Most people do far worse.'
              : 'Your ranges were too narrow: you were more certain than your knowledge justified.'}{' '}
            In studies, people asked for 90% ranges usually catch only around half of the true answers. Feeling sure is not the same
            as being right; wider ranges are the honest answer when you don&apos;t know.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 9. Present bias: now vs later ----------

function NowOrLater() {
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const flipped = a === 0 && b === 1;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Question 1. Which would you rather have?</p>
        <Choice onClick={() => setA(0)} selected={a === 0} disabled={a !== null}>{inr(1000)} today</Choice>
        <Choice onClick={() => setA(1)} selected={a === 1} disabled={a !== null}>{inr(1100)} in one week</Choice>
      </div>
      {a !== null && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Question 2. And now?</p>
          <Choice onClick={() => setB(0)} selected={b === 0} disabled={b !== null}>{inr(1000)} in 52 weeks</Choice>
          <Choice onClick={() => setB(1)} selected={b === 1} disabled={b !== null}>{inr(1100)} in 53 weeks</Choice>
        </div>
      )}
      {b !== null && (
        <Reveal title={flipped ? 'You switched sides, like most people do.' : 'Look at both questions together.'}>
          <p>
            Both questions offer the same deal: wait <b>one extra week</b> for <b>{inr(100)} more</b> (a 10% return in a week, which is enormous).
            {flipped
              ? ' Far in the future the extra week seemed worth waiting for, but when the money was available today you took it. Your patience depends on how close the reward is.'
              : a === 0 ? ' You took the money now both times, so your choices were at least consistent.' : ' You waited both times: consistent and patient.'}
          </p>
          <p>
            This switch is called <b>hyperbolic discounting</b> (present bias). It explains why a diet or savings plan that starts
            &ldquo;next month&rdquo; sounds easy, but is hard to begin when next month becomes today.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 10. Loss aversion: coin-flip bets ----------

function LossBets() {
  const WINS = [1000, 1500, 2000, 2500, 3000, 4000];
  const [answers, setAnswers] = useState<(boolean | null)[]>(WINS.map(() => null));
  const done = answers.every(x => x !== null);
  const firstYes = WINS.find((_, i) => answers[i]);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        Each bet is one flip of a fair coin. Tails, you <b>lose {inr(1000)}</b>. Heads, you <b>win</b> the amount shown. Would you take it?
      </p>
      <ul className="flex flex-col gap-2">
        {WINS.map((w, i) => (
          <li key={w} className="flex items-center justify-between gap-2 p-2 rounded-md border border-border_color bg-main_background">
            <span className="text-sm">Lose {inr(1000)} or win <b>{inr(w)}</b></span>
            <span className="flex gap-1">
              {[true, false].map(v => (
                <button key={String(v)} type="button" aria-pressed={answers[i] === v} disabled={done}
                  onClick={() => setAnswers(as => as.map((x, k) => (k === i ? v : x)))}
                  className={`px-3 py-1 text-xs rounded-md border ${answers[i] === v ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
                  {v ? 'Take it' : 'No'}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {done && (
        <Reveal title={firstYes ? `You needed a possible win of about ${inr(firstYes)} to risk losing ${inr(1000)}.` : `You turned down every bet, even a 4-to-1 payout.`}>
          <p>
            On average, every bet above {inr(1000)} makes you money: a win of {inr(1500)} is worth +{inr(250)} per flip. A purely
            rational player takes all of them except perhaps the first.
          </p>
          <p>
            Most people only accept when the win is about <b>twice the loss</b>, because a loss hurts roughly twice as much as an
            equal gain feels good. That ratio is <b>loss aversion</b>.
            {firstYes ? ` Yours is about ${(firstYes / 1000).toFixed(1)}×.` : ''}
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 11. Clustering illusion: which sequence is random? ----------

const longestRun = (s: string) => { let best = 1, cur = 1; for (let i = 1; i < s.length; i++) { cur = s[i] === s[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return best; };
function realRandom() {
  let s = '';
  do { s = Array.from({ length: 20 }, () => (Math.random() < 0.5 ? 'H' : 'T')).join(''); } while (longestRun(s) < 4);
  return s;
}
function humanLike() {
  let s = '';
  do {
    s = Math.random() < 0.5 ? 'H' : 'T';
    while (s.length < 20) {
      const last = s[s.length - 1];
      const run = s.length >= 3 && s.slice(-3) === last.repeat(3);
      s += run || Math.random() < 0.7 ? (last === 'H' ? 'T' : 'H') : last;
    }
  } while (Math.abs([...s].filter(c => c === 'H').length - 10) > 1);
  return s;
}

function SpotTheRandom() {
  const ROUNDS = 3;
  const makeRound = () => { const real = realRandom(); const fake = humanLike(); const realFirst = Math.random() < 0.5; return { seqs: realFirst ? [real, fake] : [fake, real], answer: realFirst ? 0 : 1 }; };
  const [rounds] = useState(() => Array.from({ length: ROUNDS }, makeRound));
  const [picks, setPicks] = useState<number[]>([]);
  const r = picks.length;
  const cur = rounds[Math.min(r, ROUNDS - 1)];
  const score = picks.filter((p, i) => p === rounds[i].answer).length;
  const Seq = ({ s }: { s: string }) => (
    <span className="flex flex-wrap gap-0.5 justify-center font-mono">
      {[...s].map((c, i) => <span key={i} className={`w-5 h-6 flex items-center justify-center text-xs rounded ${c === 'H' ? 'bg-accent_color_hover text-accent_contrast' : 'border border-border_color'}`}>{c}</span>)}
    </span>
  );
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        One sequence is 20 real coin flips. The other was made to <i>look</i> random, the way people write random sequences.
        Which one is the real coin? Round {Math.min(r + 1, ROUNDS)} of {ROUNDS}.
      </p>
      {r < ROUNDS && (
        <div className="flex flex-col gap-2">
          {cur.seqs.map((s, i) => <Choice key={s + i} onClick={() => setPicks(p => [...p, i])}><Seq s={s} /></Choice>)}
        </div>
      )}
      {r === ROUNDS && (
        <Reveal title={`You spotted the real coin ${score} of ${ROUNDS} times.`}>
          {rounds.map((rd, i) => (
            <div key={i} className="flex flex-col gap-1">
              <span className="text-xs opacity-70">Round {i + 1}: real coin {picks[i] === rd.answer ? '✓' : '✗'} (longest streak {longestRun(rd.seqs[rd.answer])})</span>
              <Seq s={rd.seqs[rd.answer]} />
            </div>
          ))}
          <p>
            Real randomness is <b>streaky</b>: 20 fair flips usually contain a run of four or more of the same side. People expect
            random to mean &ldquo;evenly mixed&rdquo;, so they see real streaks as patterns (a hot player, a lucky number, a trend in
            sales) and switch sides too often when faking randomness. That is the <b>clustering illusion</b>.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 12. Survivorship bias: returning planes ----------

function ArmourPlanes() {
  const AREAS = ['Wings', 'Fuselage (body)', 'Tail', 'Engines', 'Cockpit'];
  const [pick, setPick] = useState<number | null>(null);
  const holes: [number, number][] = [
    [40, 50], [48, 46], [30, 54], [24, 58], [150, 50], [160, 46], [170, 54], [176, 60], [36, 47], [164, 51],
    [98, 70], [102, 80], [96, 92], [104, 98], [100, 106], [98, 86],
    [86, 128], [114, 130], [92, 132], [108, 126],
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        In the Second World War, analysts studied bomber planes that <b>returned</b> from missions. Each dot is where bullet holes
        clustered. Armour is heavy, so you can only add it to one area. Where should it go?
      </p>
      <svg viewBox="0 0 200 150" className="w-full max-w-xs mx-auto" role="img" aria-label="Plane seen from above with bullet holes on the wings, body and tail, and none on the engines or cockpit">
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M100 12 C106 12 108 22 108 34 L108 118 C108 126 104 132 100 136 C96 132 92 126 92 118 L92 34 C92 22 94 12 100 12Z" />
          <path d="M92 42 L12 58 L12 66 L92 58 Z M108 42 L188 58 L188 66 L108 58 Z" />
          <path d="M94 120 L74 136 L74 142 L100 134 L126 142 L126 136 L106 120" />
          <ellipse cx="62" cy="52" rx="5" ry="9" /><ellipse cx="138" cy="52" rx="5" ry="9" />
          <path d="M96 22 Q100 16 104 22" />
        </g>
        {holes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" className="fill-red-600" />)}
      </svg>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {AREAS.map((a, i) => <Choice key={a} onClick={() => setPick(i)} selected={pick === i} disabled={pick !== null}
          state={pick === null ? null : i === 3 || i === 4 ? 'right' : pick === i ? 'wrong' : null}>{a}</Choice>)}
      </div>
      {pick !== null && (
        <Reveal title="Armour the places with NO holes: the engines and cockpit.">
          <p>
            The statistician Abraham Wald pointed out that these were only the planes that <b>made it back</b>. Planes hit in the
            engines or cockpit mostly didn&apos;t return, which is why there are no holes there in the data. The holes show where a
            plane can be hit and still survive.
          </p>
          <p>That is <b>survivorship bias</b>: studying only the winners (successful companies, famous dropouts, old buildings that still stand) hides why the others failed.</p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 13. Attribute substitution: quick-answer puzzles ----------

const CRT = [
  { q: `A bat and a ball cost ${inr(110)} in total. The bat costs ${inr(100)} more than the ball. How much does the ball cost (₹)?`, a: 5, gut: 10, why: `If the ball cost ₹10, the bat would cost ₹110 and the total ₹120. Ball ₹5 + bat ₹105 = ₹110.` },
  { q: 'If 5 machines take 5 minutes to make 5 widgets, how many minutes would 100 machines take to make 100 widgets?', a: 5, gut: 100, why: 'Each machine makes one widget in 5 minutes, so 100 machines make 100 widgets in the same 5 minutes.' },
  { q: 'A patch of lily pads doubles in size every day. It takes 48 days to cover the whole lake. How many days to cover half the lake?', a: 47, gut: 24, why: 'It doubles each day, so it is half covered one day before it is fully covered.' },
];

function QuickPuzzles() {
  const [vals, setVals] = useState(CRT.map(() => ''));
  const [done, setDone] = useState(false);
  const score = CRT.filter((c, i) => Number(vals[i]) === c.a).length;
  const gut = CRT.filter((c, i) => Number(vals[i]) === c.gut).length;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">Three quick puzzles. Answer with the first number that comes to mind, then check.</p>
      <ol className="flex flex-col gap-3">
        {CRT.map((c, i) => (
          <li key={i} className="flex flex-col gap-1">
            <label htmlFor={`crt-${i}`} className="text-sm">{i + 1}. {c.q}</label>
            <input id={`crt-${i}`} inputMode="decimal" value={vals[i]} disabled={done} className={field}
              onChange={e => setVals(v => v.map((x, k) => (k === i ? e.target.value : x)))} />
            {done && (
              <span className={`text-xs ${Number(vals[i]) === c.a ? 'text-green-600' : 'text-red-600'}`}>
                {Number(vals[i]) === c.a ? '✓' : '✗'} Answer: {c.a}. {c.why}
              </span>
            )}
          </li>
        ))}
      </ol>
      {!done && <button className={`${btnPrimary} self-start`} disabled={vals.some(v => v.trim() === '')} onClick={() => setDone(true)}>Check</button>}
      {done && (
        <Reveal title={`${score} of 3 correct${gut ? `, and ${gut} matched the tempting quick answer` : ''}.`}>
          <p>
            Each puzzle has an answer that pops into your head instantly (₹10, 100, 24) and is wrong. The fast mind swaps the real
            question for an easier one that looks similar: <b>attribute substitution</b>. In Shane Frederick&apos;s research, even many
            students at top universities gave the quick answers. Being clever doesn&apos;t protect you; pausing to check does.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 14. Sunk cost: two trips ----------

function TwoTrips() {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        Months ago you paid <b>{inr(10000)}</b> for a weekend trip to Goa. Last week you paid <b>{inr(5000)}</b> for a weekend trip
        to Ooty, which you think you would <b>enjoy more</b>. Now you realise both are on the same weekend. Neither can be refunded or
        sold. Which trip do you take?
      </p>
      <div className="flex flex-col gap-2">
        <Choice onClick={() => setPick(0)} selected={pick === 0} disabled={pick !== null}>Goa: the {inr(10000)} trip</Choice>
        <Choice onClick={() => setPick(1)} selected={pick === 1} disabled={pick !== null}>Ooty: the {inr(5000)} trip I would enjoy more</Choice>
      </div>
      {pick !== null && (
        <Reveal title="The money is gone either way.">
          <ResultBars caption="What people chose in Arkes & Blumer’s 1985 study (same story, different places)" rows={[
            { label: 'The more expensive trip', value: 54, mine: pick === 0 }, { label: 'The trip they would enjoy more', value: 46, mine: pick === 1 },
          ]} />
          <p>
            You will have spent {inr(15000)} whatever you choose, so the only thing left to decide is which weekend you&apos;d enjoy
            more. Yet over half of people chose the less enjoyable trip, because wasting the bigger amount felt worse. That is the
            <b> sunk cost fallacy</b>: letting money you can&apos;t get back drive the decision.
          </p>
        </Reveal>
      )}
    </div>
  );
}

// ---------- 15. Availability: letter positions ----------

function LetterR() {
  const [pick, setPick] = useState<number | null>(null);
  const opts = ['More often as the FIRST letter (like “road”)', 'More often as the THIRD letter (like “car”)'];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed">
        Think about the letter <b>R</b> in ordinary English text. Does it appear more often as the first letter of a word or as
        the third letter? Answer quickly.
      </p>
      <div className="flex flex-col gap-2">
        {opts.map((o, i) => <Choice key={o} onClick={() => setPick(i)} selected={pick === i} disabled={pick !== null}
          state={pick === null ? null : i === 1 ? 'right' : pick === i ? 'wrong' : null}>{o}</Choice>)}
      </div>
      {pick !== null && (
        <Reveal title="The third position: words like car, are, word, hard, more, born.">
          <p>
            It is much easier to <i>think of</i> words by their first letter (road, rain, red…) than by their third, so first-letter
            words feel more common. In Tversky and Kahneman&apos;s 1973 study about 7 in 10 people picked &ldquo;first letter&rdquo;.
          </p>
          <p>That is the <b>availability heuristic</b>: we judge how common something is by how easily examples come to mind, which is also why plane crashes and shark attacks feel more common than they are.</p>
        </Reveal>
      )}
    </div>
  );
}

export const EXPERIMENTS: Experiment[] = [
  { id: 'wason', title: 'Guess the secret rule', teaser: 'Find the rule behind 2, 4, 6 by testing your own sequences.', biases: [1, 74], minutes: 3, Component: Wason246 },
  { id: 'anchoring', title: 'Five-second sum', teaser: 'Estimate a multiplication before the clock runs out.', biases: [2], minutes: 1, Component: AnchoringEstimate },
  { id: 'framing', title: 'The outbreak plans', teaser: 'Choose between two plans to deal with a deadly disease.', biases: [4, 7], minutes: 1, Component: FramingDisease },
  { id: 'decoy', title: 'Pick a subscription', teaser: 'Three plans, one choice. Which would you buy?', biases: [16, 88, 20], minutes: 1, Component: DecoyPlans },
  { id: 'coins', title: 'Five heads in a row', teaser: 'Predict the next coin flip, then flip a million to check.', biases: [56, 57], minutes: 1, Component: CoinStreaks },
  { id: 'linda', title: 'Linda the activist', teaser: 'A classic question that most people get wrong.', biases: [63, 156], minutes: 1, Component: LindaProblem },
  { id: 'baserate', title: 'You tested positive', teaser: 'How worried should you be? Estimate, then see 1,000 people.', biases: [58, 68], minutes: 2, Component: BaseRateTest },
  { id: 'calibration', title: 'How sure are you?', teaser: 'Give 90% ranges for ten facts and test your confidence.', biases: [8, 101, 218], minutes: 4, Component: CalibrationQuiz },
  { id: 'nowlater', title: 'Money now or later', teaser: 'Two simple choices about waiting for ₹100 more.', biases: [19, 99], minutes: 1, Component: NowOrLater },
  { id: 'loss', title: 'Would you take the bet?', teaser: 'Six coin-flip bets. Find your personal loss-aversion ratio.', biases: [7], minutes: 1, Component: LossBets },
  { id: 'random', title: 'Spot the real coin', teaser: 'One sequence is random, one is fake. Can you tell?', biases: [62, 190, 51], minutes: 2, Component: SpotTheRandom },
  { id: 'planes', title: 'Armour the bomber', teaser: 'A Second World War puzzle about where to add armour.', biases: [59, 136], minutes: 1, Component: ArmourPlanes },
  { id: 'puzzles', title: 'Three quick puzzles', teaser: 'Easy-looking questions where the first answer is wrong.', biases: [166, 8], minutes: 2, Component: QuickPuzzles },
  { id: 'trips', title: 'Two trips, one weekend', teaser: 'You paid for both. Which do you take?', biases: [5, 135], minutes: 1, Component: TwoTrips },
  { id: 'letters', title: 'The letter R', teaser: 'A one-question test of how your memory judges frequency.', biases: [3], minutes: 1, Component: LetterR },
];

export const experimentsFor = (biasId: number) => EXPERIMENTS.filter(e => e.biases.includes(biasId));

/** One experiment, full page: intro, the interactive part, links to the biases it shows. */
export function ExperimentView({ exp, onOpenBias }: { exp: Experiment; onOpenBias: (id: number) => void }) {
  const [run, setRun] = useState(0);
  const { Component } = exp;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">{exp.title}</h2>
        <p className="text-sm opacity-70">{exp.teaser}</p>
      </div>
      <section className={card} aria-label="Experiment">
        <Component key={run} />
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => setRun(r => r + 1)}>↻ Try again</button>
        <span className="text-xs opacity-60 ml-1">Shows:</span>
        {exp.biases.map(id => {
          const b = getBias(id);
          return b ? <button key={id} className={chip} onClick={() => onOpenBias(id)}>{b.name}</button> : null;
        })}
      </div>
    </div>
  );
}
