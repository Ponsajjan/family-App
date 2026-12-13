import { useState } from "react";
import { About, Hint, LINE, PAL, Range, Reading, Stage, Svg, T, TEXT, btn, polar, pressable } from "./ui";

// ═════════════════════════ Big Five ═════════════════════════

const BIG5 = [
  { id: 'O', name: 'Openness', low: 'Practical, conventional, prefers the familiar', high: 'Curious, imaginative, loves new ideas and experiences' },
  { id: 'C', name: 'Conscientiousness', low: 'Flexible and spontaneous, can be disorganised', high: 'Organised, dependable, plans ahead' },
  { id: 'E', name: 'Extraversion', low: 'Reserved, recharges alone', high: 'Outgoing, talkative, energised by people' },
  { id: 'A', name: 'Agreeableness', low: 'Direct, competitive, sceptical', high: 'Warm, cooperative, trusting' },
  { id: 'N', name: 'Neuroticism (emotional sensitivity)', low: 'Calm, steady under stress', high: 'Feels worry, stress and moods strongly' },
];

export function BigFive() {
  const [v, setV] = useState([50, 50, 50, 50, 50]);
  const set = (i: number, n: number) => setV(xs => xs.map((x, j) => (j === i ? n : x)));
  return (
    <>
      <Stage>
        <p className="text-sm opacity-80">Move each slider to where you think you are. Each trait is a spectrum; neither end is better.</p>
        <ul className="flex flex-col gap-4">
          {BIG5.map((t, i) => (
            <li key={t.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold flex items-center gap-2">
                  <span aria-hidden="true" className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold" style={{ background: PAL[i], color: '#fff' }}>{t.id}</span>
                  {t.name}
                </span>
                <span className="tabular-nums text-xs opacity-70">{v[i]}</span>
              </div>
              <input type="range" min={0} max={100} value={v[i]} onChange={e => set(i, Number(e.target.value))} aria-label={t.name} className="w-full accent-current" />
              <div className="relative h-2 rounded-full bg-main_background border border-border_color" aria-hidden="true">
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${v[i]}%`, background: PAL[i] }} />
              </div>
              <p className="text-xs flex justify-between gap-3 opacity-70"><span className="text-left">{t.low}</span><span className="text-right">{t.high}</span></p>
              <p className="text-sm"><span className="opacity-60">You: </span>{v[i] < 35 ? t.low : v[i] > 65 ? t.high : 'In the middle: a bit of both, depending on the situation.'}</p>
            </li>
          ))}
        </ul>
        <Hint>Your profile is the five numbers together: OCEAN {v.join(' · ')}.</Hint>
      </Stage>
      <About
        how={['Use it to understand differences, not to judge: a low-agreeableness colleague may be the one who spots problems.', 'Notice the fit between your traits and your work or habits; small changes to your setting often beat trying to change yourself.', 'Traits shift slowly through life: most people become more conscientious and agreeable, and calmer, with age.']}
        source="Grew out of studies of the words people use to describe each other (Tupes and Christal, 1961; Lewis Goldberg, 1980s–90s; Paul Costa and Robert McCrae’s NEO inventories, 1985 onward)."
        caveat="The best-supported model of personality in research. This page uses your own guess; for a real measurement, use a validated questionnaire such as the free IPIP-NEO." />
    </>
  );
}

// ═════════════════════════ Four temperaments (Eysenck) ═════════════════════════

const TEMPS = [
  { id: 'melancholic', name: 'Melancholic', where: 'introvert, emotionally sensitive', words: ['moody', 'anxious', 'rigid', 'sober', 'pessimistic', 'reserved', 'unsociable', 'quiet'], color: PAL[0] },
  { id: 'choleric', name: 'Choleric', where: 'extravert, emotionally sensitive', words: ['touchy', 'restless', 'aggressive', 'excitable', 'changeable', 'impulsive', 'optimistic', 'active'], color: PAL[7] },
  { id: 'phlegmatic', name: 'Phlegmatic', where: 'introvert, emotionally stable', words: ['passive', 'careful', 'thoughtful', 'peaceful', 'controlled', 'reliable', 'even-tempered', 'calm'], color: PAL[2] },
  { id: 'sanguine', name: 'Sanguine', where: 'extravert, emotionally stable', words: ['sociable', 'outgoing', 'talkative', 'responsive', 'easygoing', 'lively', 'carefree', 'leadership'], color: PAL[3] },
];

export function Temperaments() {
  const [ext, setExt] = useState(65);
  const [neu, setNeu] = useState(35);
  const C = 160, R = 120;
  const t = TEMPS[(neu >= 50 ? 0 : 2) + (ext >= 50 ? 1 : 0)];
  const quads = [{ t: TEMPS[0], x: C - R, y: C - R }, { t: TEMPS[1], x: C, y: C - R }, { t: TEMPS[2], x: C - R, y: C }, { t: TEMPS[3], x: C, y: C }];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 330" label={`Four temperaments. You are ${t.name}.`}>
          <defs><clipPath id="temp-clip"><circle cx={C} cy={C} r={R} /></clipPath></defs>
          <g clipPath="url(#temp-clip)">
            {quads.map(q => (
              <g key={q.t.id} {...pressable(q.t.name, () => { setExt(q.x < C ? 25 : 75); setNeu(q.y < C ? 75 : 25); }, q.t === t)}>
                <rect x={q.x} y={q.y} width={R} height={R} fill={q.t.color} fillOpacity={q.t === t ? 0.4 : 0.15} />
              </g>
            ))}
          </g>
          <circle cx={C} cy={C} r={R} fill="none" stroke={LINE} />
          <line x1={C - R} x2={C + R} y1={C} y2={C} stroke={TEXT} strokeOpacity={0.5} />
          <line x1={C} x2={C} y1={C - R} y2={C + R} stroke={TEXT} strokeOpacity={0.5} />
          {quads.map(q => (
            <g key={q.t.id} pointerEvents="none">
              {/* Name above the quarter's centre on top, below it on the bottom, so the dot never covers it. */}
              <T x={C + (q.x < C ? -1 : 1) * R * 0.45} y={q.y < C ? C - R * 0.5 - 28 : C + R * 0.5 + 16} size={11} weight={700}>{q.t.name}</T>
              <T x={C + (q.x < C ? -1 : 1) * R * 0.45} y={q.y < C ? C - R * 0.5 - 14 : C + R * 0.5 + 30} size={8.5} opacity={0.75}>{q.t.words.slice(0, 2).join(', ')}</T>
            </g>
          ))}
          <T x={C} y={C - R - 10} size={10} weight={600}>Unstable (emotional)</T>
          <T x={C} y={C + R + 12} size={10} weight={600}>Stable (calm)</T>
          <T x={C - R - 4} y={C + R + 30} size={10} weight={600} anchor="start">← Introvert</T>
          <T x={C + R + 4} y={C + R + 30} size={10} weight={600} anchor="end">Extravert →</T>
          <circle cx={C + ((ext - 50) / 50) * R * 0.92} cy={C - ((neu - 50) / 50) * R * 0.92} r={7} fill={TEXT} stroke="rgba(var(--main_background))" strokeWidth={2.5} pointerEvents="none" />
        </Svg>
        <div className="grid sm:grid-cols-2 gap-4">
          <Range label="Energy from people" value={ext} onChange={setExt} low="Introvert" high="Extravert" />
          <Range label="How strongly you react emotionally" value={neu} onChange={setNeu} low="Stable, calm" high="Sensitive, changeable" />
        </div>
        <Reading title={t.name} color={t.color}>
          <p>{t.where[0].toUpperCase() + t.where.slice(1)}. Eysenck’s words for this quarter: {t.words.join(', ')}.</p>
        </Reading>
      </Stage>
      <About
        how={['Read the two axes, not just the label: they are what matter.', 'Most people sit near the middle, where the names fit loosely.', 'Useful for seeing why two people react so differently to the same event.']}
        source="The four temperaments come from ancient Greek medicine (Hippocrates, Galen). Hans Eysenck (1960s) mapped them onto two measured dimensions, extraversion and neuroticism; the words around his circle are shown here."
        caveat="The ancient theory of body fluids was wrong, but Eysenck’s two dimensions are real and survive in the Big Five. The four boxes themselves are only a rough grouping." />
    </>
  );
}

// ═════════════════════════ Johari window ═════════════════════════

const JOHARI = [
  { id: 'open', name: 'Open', text: 'Known to you and to others: your public self.', color: PAL[2] },
  { id: 'blind', name: 'Blind spot', text: 'Others see it, you don’t: habits, effects you have on people.', color: PAL[1] },
  { id: 'hidden', name: 'Hidden', text: 'You know it, others don’t: private feelings, worries, history.', color: PAL[0] },
  { id: 'unknown', name: 'Unknown', text: 'Nobody knows yet: untested talents, buried feelings.', color: PAL[6] },
];

export function Johari() {
  const [share, setShare] = useState(40);
  const [ask, setAsk] = useState(40);
  const X0 = 50, Y0 = 50, S = 260;
  const vx = X0 + 40 + (ask / 100) * (S - 80), hy = Y0 + 40 + (share / 100) * (S - 80);
  const rects = [
    { q: JOHARI[0], x: X0, y: Y0, w: vx - X0, h: hy - Y0 },
    { q: JOHARI[1], x: vx, y: Y0, w: X0 + S - vx, h: hy - Y0 },
    { q: JOHARI[2], x: X0, y: hy, w: vx - X0, h: Y0 + S - hy },
    { q: JOHARI[3], x: vx, y: hy, w: X0 + S - vx, h: Y0 + S - hy },
  ];
  const openPct = Math.round(((vx - X0) * (hy - Y0)) / (S * S) * 100);
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 320" label={`Johari window. Your open area is ${openPct}% of the window.`}>
          {rects.map(r => (
            <g key={r.q.id}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.q.color} fillOpacity={0.3} stroke="rgba(var(--main_background))" strokeWidth={2} />
              {r.w > 50 && r.h > 30 && <T x={r.x + r.w / 2} y={r.y + r.h / 2} size={r.w > 90 ? 13 : 10} weight={700}>{r.q.name}</T>}
            </g>
          ))}
          {/* Axis labels follow the dividers (the two centres are always S/2 apart, so they never meet). */}
          <T x={Math.max(X0 + 40, (X0 + vx) / 2)} y={Y0 - 10} size={10} weight={600}>Known to self</T>
          <T x={Math.min(X0 + S - 44, (vx + X0 + S) / 2)} y={Y0 - 10} size={10} weight={600}>Not known to self</T>
          <T x={X0 - 12} y={Math.max(Y0 + 44, (Y0 + hy) / 2)} size={10} weight={600} rotate={-90}>Known to others</T>
          <T x={X0 - 12} y={Math.min(Y0 + S - 50, (hy + Y0 + S) / 2)} size={10} weight={600} rotate={-90}>Not known to others</T>
        </Svg>
        <div className="grid sm:grid-cols-2 gap-4">
          <Range label="How much you share about yourself" value={share} onChange={setShare} low="Very private" high="Very open" />
          <Range label="How much feedback you ask for" value={ask} onChange={setAsk} low="Rarely" high="Often" />
        </div>
        <Reading title={`Your open area: about ${openPct}% of the window`} color={PAL[2]}>
          <p>Sharing shrinks the hidden area; asking for feedback shrinks the blind spot. Both grow the open area, where trust and good teamwork live.</p>
          <ul className="list-disc pl-5">{JOHARI.map(q => <li key={q.id}><b>{q.name}:</b> {q.text}</li>)}</ul>
        </Reading>
      </Stage>
      <About
        how={['Ask two people you trust: “What’s one thing I do that I might not notice?” That is your blind spot shrinking.', 'Share a little more than usual with someone safe and see what happens.', 'Teams use it in workshops: each person picks words for themselves and for each other, then compares.']}
        source="Joseph Luft and Harrington Ingham, 1955. The name joins their first names."
        caveat="A thinking tool for self-awareness and trust, not a measurement. The slider-driven sizes are illustrative." />
    </>
  );
}

// ═════════════════════════ Attachment styles ═════════════════════════

const ATTACH = [
  { id: 'secure', name: 'Secure', text: 'Comfortable with closeness and with independence. Trusts others and expects to be treated well.', help: 'Keep investing in relationships that feel safe; you can be a steadying presence for others.', color: PAL[2] },
  { id: 'anxious', name: 'Anxious (preoccupied)', text: 'Wants closeness and fears being left. Often worries about the relationship and seeks reassurance.', help: 'Notice the urge to check or chase; soothe yourself first, then ask directly for what you need.', color: PAL[1] },
  { id: 'avoidant', name: 'Avoidant (dismissive)', text: 'Values independence, uncomfortable depending on others or with too much closeness.', help: 'Practise small moments of sharing and letting others help; notice when you pull away.', color: PAL[0] },
  { id: 'fearful', name: 'Fearful (disorganised)', text: 'Wants closeness but fears getting hurt, so pulls people in and pushes them away.', help: 'Safe, steady relationships and therapy help a lot; go slowly and be kind to yourself.', color: PAL[6] },
];

export function Attachment() {
  const [anx, setAnx] = useState(30);
  const [avo, setAvo] = useState(30);
  const X0 = 50, Y0 = 20, S = 250;
  const a = ATTACH[anx < 50 ? (avo < 50 ? 0 : 2) : (avo < 50 ? 1 : 3)];
  const boxes = [
    { s: ATTACH[2], x: X0, y: Y0 }, { s: ATTACH[3], x: X0 + S / 2, y: Y0 },
    { s: ATTACH[0], x: X0, y: Y0 + S / 2 }, { s: ATTACH[1], x: X0 + S / 2, y: Y0 + S / 2 },
  ];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 310 310" label={`Attachment styles. You are closest to ${a.name}.`}>
          {boxes.map(b => (
            <g key={b.s.id} {...pressable(b.s.name, () => { setAnx(b.x > X0 ? 75 : 25); setAvo(b.y > Y0 ? 25 : 75); }, b.s === a)}>
              <rect x={b.x} y={b.y} width={S / 2} height={S / 2} fill={b.s.color} fillOpacity={b.s === a ? 0.42 : 0.15} stroke="rgba(var(--main_background))" strokeWidth={2} />
              {/* Names sit toward the outer edge, clear of the quarter's centre where a tap puts the dot. */}
              <T x={b.x + S / 4} y={b.y + (b.y === Y0 ? 22 : S / 2 - 36)} size={11.5} weight={700}>{b.s.name.split(' (')[0]}</T>
              {b.s.name.includes('(') && <T x={b.x + S / 4} y={b.y + (b.y === Y0 ? 37 : S / 2 - 21)} size={9} opacity={0.75}>({b.s.name.split(' (')[1]}</T>}
            </g>
          ))}
          <circle cx={X0 + (anx / 100) * S} cy={Y0 + S - (avo / 100) * S} r={7} fill={TEXT} stroke="rgba(var(--main_background))" strokeWidth={2.5} pointerEvents="none" />
          <T x={X0 + S / 2} y={Y0 + S + 16} size={10} weight={600}>Anxiety about the relationship →</T>
          <T x={X0 - 14} y={Y0 + S / 2} size={10} weight={600} rotate={-90}>Avoidance of closeness →</T>
        </Svg>
        <div className="grid sm:grid-cols-2 gap-4">
          <Range label="I worry about being rejected or left" value={anx} onChange={setAnx} low="Rarely" high="Often" />
          <Range label="I’m uncomfortable depending on others" value={avo} onChange={setAvo} low="Rarely" high="Often" />
        </div>
        <Reading title={a.name} color={a.color}>
          <p>{a.text}</p>
          <p><b>What helps:</b> {a.help}</p>
        </Reading>
      </Stage>
      <About
        how={['Think of close relationships in general, not one person.', 'Styles are not fixed: many people become more secure through steady relationships or therapy (“earned security”).', 'Knowing a partner’s style explains a lot: an anxious and an avoidant partner can trigger each other in a chase-and-retreat loop.']}
        source="John Bowlby and Mary Ainsworth studied infant attachment (1950s–70s). Cindy Hazan and Phillip Shaver applied it to adult love (1987); Kim Bartholomew and Leonard Horowitz proposed the four styles (1991); Brennan, Clark and Shaver showed the two underlying dimensions (1998)."
        caveat="Well researched. The two dimensions describe people better than the four boxes; most people sit somewhere in between." />
    </>
  );
}

// ═════════════════════════ Enneagram ═════════════════════════

const ENNEA = [
  { n: 1, name: 'Reformer', want: 'to be good and right', fear: 'being wrong or corrupt' },
  { n: 2, name: 'Helper', want: 'to be loved and needed', fear: 'being unwanted' },
  { n: 3, name: 'Achiever', want: 'to be valuable and successful', fear: 'being worthless' },
  { n: 4, name: 'Individualist', want: 'to be authentic and unique', fear: 'having no identity' },
  { n: 5, name: 'Investigator', want: 'to be capable and understand', fear: 'being useless or helpless' },
  { n: 6, name: 'Loyalist', want: 'security and support', fear: 'being without support' },
  { n: 7, name: 'Enthusiast', want: 'to be satisfied and free', fear: 'missing out or being in pain' },
  { n: 8, name: 'Challenger', want: 'to protect themselves and be in control', fear: 'being controlled or harmed' },
  { n: 9, name: 'Peacemaker', want: 'inner peace and harmony', fear: 'conflict and separation' },
];
const CENTRE = (n: number) => ([8, 9, 1].includes(n) ? { name: 'Gut (instinct)', color: PAL[7] } : [2, 3, 4].includes(n) ? { name: 'Heart (feeling)', color: PAL[4] } : { name: 'Head (thinking)', color: PAL[0] });

export function Enneagram() {
  const [sel, setSel] = useState(9);
  const C = 160, R = 118;
  const at = (n: number) => polar(C, C, R, 90 - 40 * (n % 9));
  const line = (ns: number[]) => ns.map((n, i) => `${i ? 'L' : 'M'}${at(n).join(',')}`).join('') + 'Z';
  const e = ENNEA[sel - 1], c = CENTRE(sel);
  const links = { 1: [4, 7], 2: [4, 8], 3: [6, 9], 4: [1, 2], 5: [7, 8], 6: [3, 9], 7: [1, 5], 8: [2, 5], 9: [3, 6] }[sel]!;
  return (
    <>
      <Stage>
        <Svg viewBox="-22 0 364 320" label={`Enneagram. Selected type ${sel}, the ${e.name}.`}>
          <circle cx={C} cy={C} r={R} fill="none" stroke={LINE} strokeWidth={1.5} />
          <path d={line([3, 6, 9])} fill="none" stroke={TEXT} strokeOpacity={0.45} strokeWidth={1.5} />
          <path d={line([1, 4, 2, 8, 5, 7])} fill="none" stroke={TEXT} strokeOpacity={0.45} strokeWidth={1.5} />
          {links.map(l => <line key={l} x1={at(sel)[0]} y1={at(sel)[1]} x2={at(l)[0]} y2={at(l)[1]} stroke={c.color} strokeWidth={3} />)}
          {ENNEA.map(t => {
            const [x, y] = at(t.n), [lx, ly] = polar(C, C, R + 26, 90 - 40 * (t.n % 9));
            const on = t.n === sel;
            return (
              <g key={t.n} {...pressable(`Type ${t.n}, ${t.name}`, () => setSel(t.n), on)}>
                <circle cx={x} cy={y} r={15} fill={CENTRE(t.n).color} fillOpacity={on ? 1 : 0.3} stroke="rgba(var(--main_background))" strokeWidth={2} />
                <T x={x} y={y} size={12} weight={700}>{t.n}</T>
                <T x={lx} y={ly} size={9.5} opacity={on ? 1 : 0.7} weight={on ? 700 : 400}>{t.name}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`Type ${e.n}: the ${e.name}`} color={c.color}>
          <p><b>Core desire:</b> {e.want}. <b>Core fear:</b> {e.fear}.</p>
          <p>Centre: {c.name}. Connected by the inner lines to types {links.join(' and ')}, which it is said to move towards under stress or growth.</p>
        </Reading>
        <Hint>Tap a number. Colours show the three centres: gut (8, 9, 1), heart (2, 3, 4) and head (5, 6, 7).</Hint>
      </Stage>
      <About
        how={['Read the core fears: the one that stings most is often the most useful clue.', 'Use it as a prompt for reflection (“what am I protecting myself from?”), not a label.']}
        source="The symbol goes back to G. I. Gurdjieff; the nine types were developed by Óscar Ichazo and Claudio Naranjo (1960s–70s). Type names here follow Don Riso and Russ Hudson."
        caveat="Popular for self-reflection and in spiritual settings, but there is little scientific evidence that the nine types are real or reliably measured." />
    </>
  );
}

// ═════════════════════════ Myers–Briggs types ═════════════════════════

const PAIRS = [
  { a: 'E', b: 'I', q: 'Where do you get energy?', an: 'Extraversion: from people and activity', bn: 'Introversion: from time alone and reflection' },
  { a: 'S', b: 'N', q: 'How do you take in information?', an: 'Sensing: facts, details, the here and now', bn: 'Intuition: patterns, ideas, possibilities' },
  { a: 'T', b: 'F', q: 'How do you decide?', an: 'Thinking: logic and consistency', bn: 'Feeling: values and effects on people' },
  { a: 'J', b: 'P', q: 'How do you deal with the outside world?', an: 'Judging: planned, settled, decided', bn: 'Perceiving: flexible, open, spontaneous' },
];
const GRID = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];

export function MyersBriggs() {
  const [code, setCode] = useState('INFJ');
  const set = (i: number, ch: string) => setCode(c => c.slice(0, i) + ch + c.slice(i + 1));
  return (
    <>
      <Stage>
        <ul className="flex flex-col gap-3">
          {PAIRS.map((p, i) => (
            <li key={p.q} className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{p.q}</span>
              <div className="grid grid-cols-2 gap-2">
                {[[p.a, p.an], [p.b, p.bn]].map(([ch, label]) => (
                  <button key={ch} type="button" onClick={() => set(i, ch)} aria-pressed={code[i] === ch}
                    className={`${btn} text-left !text-xs ${code[i] === ch ? '!bg-accent_color_hover text-accent_contrast border-transparent' : ''}`}>
                    <b>{ch}</b> · {label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-4 gap-1.5 max-w-[20rem] w-full mx-auto" role="group" aria-label="The 16 types">
          {GRID.map((g, i) => (
            <button key={g} type="button" onClick={() => setCode(g)} aria-pressed={code === g}
              className={`py-2 text-xs font-semibold rounded-md border tabular-nums ${code === g ? 'border-transparent text-white' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}
              style={code === g ? { background: PAL[[0, 1, 2, 6][Math.floor(i / 4)]] } : undefined}>
              {g}
            </button>
          ))}
        </div>
        <Reading title={`Your four letters: ${code}`}>
          <ul className="list-disc pl-5">{PAIRS.map((p, i) => <li key={p.q}>{code[i] === p.a ? p.an : p.bn}</li>)}</ul>
        </Reading>
      </Stage>
      <About
        how={['Treat each letter as a preference, like being left- or right-handed, not an ability.', 'Most people are near the middle on at least one pair; small changes in mood can flip a letter.', 'If you want a research-backed picture of personality, see the Big Five chart.']}
        source="Katharine Cook Briggs and Isabel Briggs Myers, building on Carl Jung’s Psychological Types (1921). The questionnaire was first published in the 1940s–60s."
        caveat="Hugely popular, but weakly supported: many people get a different type when they retake it a few weeks later, and the four either/or splits don’t match how traits are actually spread. Fine for conversation, not for hiring or big decisions." />
    </>
  );
}
