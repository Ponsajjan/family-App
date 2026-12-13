import { useState } from "react";
import { About, BG, Hint, LINE, PAL, Pick, Range, Reading, Stage, Svg, T, TEXT, polar, pressable, sector } from "./ui";

/** More emotion wheels and word maps, plus the Wheel of Life. */

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Rotation that lays text along the radius at a math angle, never upside down. */
function radialRot(deg: number) {
  const m = ((deg + 540) % 360) - 180;
  return m > 90 || m < -90 ? -m + 180 : -m;
}

/** Pointer position in the SVG's own coordinates. */
function svgPoint(e: React.MouseEvent<SVGSVGElement>): [number, number] | null {
  const svg = e.currentTarget, p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); if (!m) return null;
  const q = p.matrixTransform(m.inverse());
  return [q.x, q.y];
}

const chip = "px-2 py-0.5 text-xs rounded-full border border-border_color bg-main_background";

// ═════════════════════════ Feelings wheel (Shaver / Parrott) ═════════════════════════

const PARROTT: { id: string; color: string; subs: { id: string; words: string[] }[] }[] = [
  { id: 'love', color: PAL[4], subs: [
    { id: 'affection', words: ['adoration', 'fondness', 'liking', 'attraction', 'caring', 'tenderness', 'compassion', 'sentimentality'] },
    { id: 'lust', words: ['arousal', 'desire', 'passion', 'infatuation'] },
    { id: 'longing', words: ['longing'] },
  ] },
  { id: 'joy', color: PAL[3], subs: [
    { id: 'cheerfulness', words: ['amusement', 'bliss', 'gaiety', 'glee', 'delight', 'enjoyment', 'gladness', 'happiness', 'jubilation', 'elation', 'satisfaction', 'euphoria'] },
    { id: 'zest', words: ['enthusiasm', 'zeal', 'excitement', 'thrill', 'exhilaration'] },
    { id: 'contentment', words: ['contentment', 'pleasure'] },
    { id: 'pride', words: ['pride', 'triumph'] },
    { id: 'optimism', words: ['eagerness', 'hope', 'optimism'] },
    { id: 'enthrallment', words: ['enthrallment', 'rapture'] },
    { id: 'relief', words: ['relief'] },
  ] },
  { id: 'surprise', color: PAL[2], subs: [
    { id: 'amazement', words: ['amazement', 'astonishment', 'surprise'] },
  ] },
  { id: 'anger', color: PAL[7], subs: [
    { id: 'irritation', words: ['aggravation', 'agitation', 'annoyance', 'grouchiness', 'grumpiness'] },
    { id: 'exasperation', words: ['exasperation', 'frustration'] },
    { id: 'rage', words: ['outrage', 'fury', 'wrath', 'hostility', 'bitterness', 'hate', 'scorn', 'spite', 'vengefulness', 'resentment'] },
    { id: 'disgust', words: ['disgust', 'revulsion', 'contempt'] },
    { id: 'envy', words: ['envy', 'jealousy'] },
    { id: 'torment', words: ['torment'] },
  ] },
  { id: 'sadness', color: PAL[0], subs: [
    { id: 'suffering', words: ['agony', 'hurt', 'anguish'] },
    { id: 'sorrow', words: ['depression', 'despair', 'hopelessness', 'gloom', 'unhappiness', 'grief', 'woe', 'misery', 'melancholy'] },
    { id: 'disappointment', words: ['dismay', 'disappointment', 'displeasure'] },
    { id: 'shame', words: ['guilt', 'shame', 'regret', 'remorse'] },
    { id: 'neglect', words: ['alienation', 'isolation', 'loneliness', 'rejection', 'homesickness', 'defeat', 'insecurity', 'embarrassment', 'humiliation'] },
    { id: 'sympathy', words: ['pity', 'sympathy'] },
  ] },
  { id: 'fear', color: PAL[6], subs: [
    { id: 'horror', words: ['alarm', 'shock', 'fright', 'horror', 'terror', 'panic', 'hysteria'] },
    { id: 'nervousness', words: ['anxiety', 'tenseness', 'uneasiness', 'apprehension', 'worry', 'distress', 'dread'] },
  ] },
];

export function FeelingsWheel() {
  const [sel, setSel] = useState<{ p: number; s: number | null }>({ p: 4, s: null });
  const C = 200, R0 = 76, R1 = 192;
  const prim = PARROTT[sel.p], sub = sel.s === null ? null : prim.subs[sel.s];

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 400 400" label="Feelings wheel: six core feelings in the middle, more precise words around them" max="30rem">
          {PARROTT.map((p, i) => {
            const a1 = 90 - 60 * i, a0 = a1 - 60, w = 60 / p.subs.length;
            const pOn = sel.p === i && sel.s === null;
            return (
              <g key={p.id}>
                <g {...pressable(`${cap(p.id)}: core feeling`, () => setSel({ p: i, s: null }), pOn)}>
                  <path d={sector(C, C, 0, R0, a0, a1)} fill={p.color} fillOpacity={pOn ? 0.95 : 0.65} stroke={pOn ? TEXT : BG} strokeWidth={2} />
                  <T x={polar(C, C, 46, a1 - 30)[0]} y={polar(C, C, 46, a1 - 30)[1]} size={11.5} weight={700} rotate={radialRot(a1 - 30)}>{p.id}</T>
                </g>
                {p.subs.map((s, j) => {
                  const b1 = a1 - j * w, b0 = b1 - w, mid = b1 - w / 2, on = sel.p === i && sel.s === j;
                  const [x, y] = polar(C, C, (R0 + R1) / 2, mid);
                  return (
                    <g key={s.id} {...pressable(`${cap(s.id)} (${p.id})`, () => setSel({ p: i, s: j }), on)}>
                      <path d={sector(C, C, R0, R1, b0, b1)} fill={p.color} fillOpacity={on ? 0.85 : sel.p === i ? 0.4 : 0.22} stroke={on ? TEXT : BG} strokeWidth={on ? 2 : 1.5} />
                      <T x={x} y={y} size={w < 10 ? 9 : 10} weight={on ? 700 : 500} rotate={radialRot(mid)}>{s.id}</T>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </Svg>
        {sub ? (
          <Reading title={`${cap(sub.id)} · a kind of ${prim.id}`} color={prim.color}>
            <p>Closer words for it. Which one fits best?</p>
            <div className="flex flex-wrap gap-1.5 pt-1">{sub.words.map(w => <span key={w} className={chip}>{w}</span>)}</div>
          </Reading>
        ) : (
          <Reading title={`${cap(prim.id)}: the core feeling`} color={prim.color}>
            <p>Can you be more precise? Tap a word on the outer ring, or scan these:</p>
            <ul className="flex flex-col gap-1 pt-1">
              {prim.subs.map(s => <li key={s.id}><b>{s.id}:</b> {s.words.join(', ')}</li>)}
            </ul>
          </Reading>
        )}
        <Hint>Start in the middle with the broad feeling, then move outward to a more exact word.</Hint>
      </Stage>
      <About
        how={['When a feeling is a blur, start with the six core words and work outward.', 'Saying the exact word (“I feel left out”, not “I feel bad”) tends to take some of the sting out; researchers call this affect labelling.', 'Use it with children or partners: point at the wheel when words are hard to find.']}
        source="The tree of six core emotions with more precise words beneath them comes from a study by Phillip Shaver and colleagues (1987), in which people sorted 135 emotion words by similarity. W. Gerrod Parrott published it as a list in 2001. Gloria Willcox’s Feelings Wheel (1982) is a similar popular tool with six different cores: mad, sad, scared, joyful, powerful and peaceful."
        caveat="Based on how English speakers group emotion words, not on brain systems. Good for finding words; other languages and cultures group feelings differently." />
    </>
  );
}

// ═════════════════════════ Geneva Emotion Wheel ═════════════════════════

const GEW: { name: string; text: string }[] = [
  { name: 'Interest', text: 'Curious and engaged: you want to know more.' },
  { name: 'Amusement', text: 'Something strikes you as funny.' },
  { name: 'Pride', text: 'Pleased with something you did or are.' },
  { name: 'Joy', text: 'Something good happened.' },
  { name: 'Pleasure', text: 'A pleasant sensation: taste, touch, music.' },
  { name: 'Contentment', text: 'Satisfied; nothing is missing right now.' },
  { name: 'Love', text: 'Warmth and closeness towards someone.' },
  { name: 'Admiration', text: 'Respect for someone else’s qualities or acts.' },
  { name: 'Relief', text: 'A worry or threat has passed.' },
  { name: 'Compassion', text: 'Moved by someone’s suffering and wanting to help.' },
  { name: 'Sadness', text: 'A loss you could not prevent.' },
  { name: 'Guilt', text: 'You did something wrong to someone.' },
  { name: 'Regret', text: 'You wish you had chosen differently.' },
  { name: 'Shame', text: 'You feel there is something wrong with you.' },
  { name: 'Disappointment', text: 'Things fell short of what you hoped.' },
  { name: 'Fear', text: 'A threat you are not sure you can handle.' },
  { name: 'Disgust', text: 'Something feels contaminating or offensive.' },
  { name: 'Contempt', text: 'Looking down on someone.' },
  { name: 'Hate', text: 'Lasting, intense hostility towards someone.' },
  { name: 'Anger', text: 'Someone blocked you or treated you unfairly.' },
];

export function GenevaWheel() {
  const [sel, setSel] = useState<{ i: number; k: number }>({ i: -1, k: 0 });
  const CX = 230, CY = 225;
  const ang = (i: number) => 81 - 18 * i;
  const e = sel.i >= 0 ? GEW[sel.i] : null;
  const lift = sel.i >= 0 ? Math.sin((ang(sel.i) * Math.PI) / 180) : 0;
  const pleasant = sel.i >= 0 && sel.i < 10, control = lift > 0.35 ? 'high' : lift < -0.35 ? 'low' : 'mid';

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 460 450" label={e ? `Geneva emotion wheel. Selected: ${e.name}, intensity ${sel.k} of 5.` : 'Geneva emotion wheel: 20 emotion families around a circle, each with five intensities'} max="34rem">
          <line x1={CX - 150} x2={CX + 150} y1={CY} y2={CY} stroke={TEXT} strokeOpacity={0.35} strokeDasharray="4 4" />
          <line x1={CX} x2={CX} y1={CY - 150} y2={CY + 150} stroke={TEXT} strokeOpacity={0.35} strokeDasharray="4 4" />
          <T x={6} y={12} size={9} anchor="start" opacity={0.65}>Unpleasant · in control</T>
          <T x={454} y={12} size={9} anchor="end" opacity={0.65}>Pleasant · in control</T>
          <T x={6} y={440} size={9} anchor="start" opacity={0.65}>Unpleasant · powerless</T>
          <T x={454} y={440} size={9} anchor="end" opacity={0.65}>Pleasant · powerless</T>
          {GEW.map((g, i) => {
            const a = ang(i), color = i < 10 ? PAL[2] : PAL[1];
            const [lx, ly] = polar(CX, CY, 134, a), c = Math.cos((a * Math.PI) / 180);
            return (
              <g key={g.name}>
                {[1, 2, 3, 4, 5].map(k => {
                  const [x, y] = polar(CX, CY, 30 + k * 19, a), on = sel.i === i && sel.k === k;
                  return (
                    <g key={k} {...pressable(`${g.name}, intensity ${k} of 5`, () => setSel({ i, k }), on)}>
                      <circle cx={x} cy={y} r={11} fill="transparent" />
                      <circle cx={x} cy={y} r={2.6 + k * 1.4} fill={on ? TEXT : color} fillOpacity={on ? 1 : sel.i === i ? 0.75 : 0.35} stroke={BG} strokeWidth={1.5} />
                    </g>
                  );
                })}
                {/* Along the spoke, reading outward, so neighbours never collide. */}
                <T x={lx} y={ly} size={10} weight={sel.i === i ? 700 : 400} anchor={c > 0 ? 'start' : 'end'} rotate={radialRot(a)}>{g.name}</T>
              </g>
            );
          })}
          <g {...pressable('No emotion felt, or a different one', () => setSel({ i: -1, k: 0 }), sel.i === -1)}>
            <circle cx={CX} cy={CY} r={22} fill={BG} stroke={TEXT} strokeOpacity={sel.i === -1 ? 0.9 : 0.4} strokeWidth={sel.i === -1 ? 2 : 1} />
            <T x={CX} y={CY} size={9} opacity={0.8}>none</T>
          </g>
        </Svg>
        {e ? (
          <Reading title={`${e.name}, ${['', 'very mild', 'mild', 'moderate', 'strong', 'very strong'][sel.k]} (${sel.k} of 5)`} color={pleasant ? PAL[2] : PAL[1]}>
            <p>{e.text}</p>
            <p>Position: <b>{pleasant ? 'pleasant' : 'unpleasant'}</b>, with {{ high: 'a sense of being able to influence things', mid: 'a middling sense of control', low: 'a sense of having little control' }[control]}.</p>
            {!pleasant && <p><b>Try:</b> {control === 'high' ? 'You feel you can act, so check that the action fits the size of the problem.' : 'Low control makes feelings heavier. Look for one small thing that is in your hands.'}</p>}
          </Reading>
        ) : (
          <Reading title="Tap a circle">
            <p>Pick the family closest to what you feel. Small circles near the middle are weak; big circles at the edge are strong. Tap “none” if nothing fits.</p>
          </Reading>
        )}
        <Hint>Green: pleasant families. Orange: unpleasant families. Top half: you feel in control; bottom half: powerless.</Hint>
      </Stage>
      <About
        how={['Pick the family first, then the size of the circle for how strong it is.', 'You can feel more than one: note each one with its own intensity.', 'Researchers use it after an event (“how did that meeting make you feel?”); it works just as well for a diary.']}
        source="Klaus Scherer and colleagues at the Swiss Center for Affective Sciences, Geneva (2005; version 2.0 later). The 20 families sit on two dimensions: how pleasant the feeling is, and how much control or power you feel. The order here follows version 2.0 approximately."
        caveat="A research instrument used in many studies. Placing emotions on just two dimensions is a simplification." />
    </>
  );
}

// ═════════════════════════ Atlas of Emotions (Ekman) ═════════════════════════

type State = [name: string, lo: number, hi: number];
const ATLAS: { id: string; name: string; color: string; trigger: string; does: string; good: string; bad: string; calm: string; states: State[] }[] = [
  { id: 'anger', name: 'Anger', color: PAL[7], trigger: 'Something blocks you, or you or someone you care about is treated unfairly.',
    does: 'It pushes you to remove the obstacle.', good: 'Set a boundary, say clearly what is not okay.', bad: 'Shouting, insults, revenge, sulking.',
    calm: 'Pause before acting; name what was blocked or unfair.',
    states: [['annoyance', 0, 3], ['frustration', 1, 4], ['exasperation', 2, 5], ['argumentativeness', 3, 6], ['bitterness', 3, 7], ['vengefulness', 5, 9], ['fury', 7, 10]] },
  { id: 'fear', name: 'Fear', color: PAL[6], trigger: 'A threat of harm: physical, emotional or social.',
    does: 'It prepares you to avoid, escape or freeze.', good: 'Take care, prepare, ask for help.', bad: 'Avoiding everything, freezing when you need to act.',
    calm: 'Slow breathing; ask “what is the actual risk, and what can I do about it?”',
    states: [['trepidation', 0, 3], ['nervousness', 1, 4], ['anxiety', 2, 6], ['dread', 4, 7], ['desperation', 5, 8], ['panic', 6, 9], ['horror', 7, 10], ['terror', 8, 10]] },
  { id: 'disgust', name: 'Disgust', color: PAL[5], trigger: 'Something toxic or offensive: a smell or taste, or a person’s actions or ideas.',
    does: 'It makes you pull away and reject.', good: 'Avoid what is really harmful; stand up to wrongdoing.', bad: 'Dehumanising people, contempt for those who are different.',
    calm: 'Separate the act from the person; ask whether it is really harmful.',
    states: [['dislike', 0, 3], ['aversion', 1, 4], ['distaste', 2, 5], ['repugnance', 4, 7], ['revulsion', 5, 8], ['abhorrence', 6, 9], ['loathing', 7, 10]] },
  { id: 'sadness', name: 'Sadness', color: PAL[0], trigger: 'Losing someone or something you value.',
    does: 'It slows you down and draws comfort from others.', good: 'Grieve, accept support, remember.', bad: 'Shutting everyone out, hopelessness that lasts.',
    calm: 'Let it be there; reach out to someone; seek help if it lasts for weeks.',
    states: [['disappointment', 0, 3], ['discouragement', 1, 4], ['distraughtness', 2, 5], ['resignation', 3, 6], ['helplessness', 4, 7], ['hopelessness', 5, 8], ['misery', 6, 9], ['despair', 6, 9], ['grief', 7, 10], ['sorrow', 7, 10], ['anguish', 8, 10]] },
  { id: 'enjoyment', name: 'Enjoyment', color: PAL[3], trigger: 'Connection, sensory pleasure, achievement, beauty.',
    does: 'It makes you want to keep doing what brought it.', good: 'Savour it, share it, let it build connection.', bad: 'Chasing it at any cost; gloating at others’ misfortune.',
    calm: 'Not needed: notice it and let it last a few seconds longer.',
    states: [['peace', 0, 3], ['sensory pleasure', 0, 4], ['amusement', 1, 5], ['compassion', 1, 5], ['schadenfreude', 1, 4], ['rejoicing', 2, 6], ['relief', 2, 6], ['pride', 3, 7], ['naches', 3, 7], ['wonder', 4, 8], ['excitement', 5, 9], ['fiero', 6, 9], ['ecstasy', 8, 10]] },
];

const ATLAS_NOTES: Record<string, string> = {
  schadenfreude: 'pleasure at someone else’s misfortune',
  naches: 'pride in the success of your child or student',
  fiero: 'the thrill of meeting a hard challenge',
  compassion: 'joy in easing someone’s suffering',
};

export function AtlasOfEmotions() {
  const [id, setId] = useState('anger');
  const [level, setLevel] = useState(40);
  const em = ATLAS.find(a => a.id === id)!;
  const v = level / 10;
  const X0 = 112, X1 = 330, top = 26, rowH = 20, H = top + em.states.length * rowH + 22;
  const sx = (n: number) => X0 + (n / 10) * (X1 - X0);
  const here = em.states.filter(([, lo, hi]) => v >= lo && v <= hi);

  return (
    <>
      <Stage>
        <Pick label="Emotion" value={id} onChange={setId} options={ATLAS.map(a => ({ id: a.id, label: a.name }))} />
        <Svg viewBox={`0 0 340 ${H}`} label={`${em.name}: ${em.states.length} states from mild to extreme. At this intensity: ${here.map(h => h[0]).join(', ') || 'none'}.`} max="34rem">
          {[0, 5, 10].map(n => (
            <g key={n}>
              <line x1={sx(n)} x2={sx(n)} y1={top - 6} y2={H - 18} stroke={LINE} strokeWidth={1} />
              <T x={sx(n)} y={top - 14} size={9} opacity={0.6} anchor={(['start', 'middle', 'end'] as const)[n / 5]}>{['mild', 'strong', 'extreme'][n / 5]}</T>
            </g>
          ))}
          {em.states.map(([name, lo, hi], i) => {
            const y = top + i * rowH + rowH / 2, on = v >= lo && v <= hi;
            return (
              <g key={name}>
                <T x={X0 - 8} y={y} size={10} anchor="end" weight={on ? 700 : 400} opacity={on ? 1 : 0.75}>{name}</T>
                <rect x={sx(lo)} y={y - 6} width={sx(hi) - sx(lo)} height={12} rx={4} fill={em.color} fillOpacity={on ? 0.85 : 0.25} />
              </g>
            );
          })}
          <line x1={sx(v)} x2={sx(v)} y1={top - 6} y2={H - 18} stroke={TEXT} strokeWidth={1.5} strokeDasharray="4 3" />
          <T x={(X0 + X1) / 2} y={H - 8} size={10} weight={600}>Intensity →</T>
        </Svg>
        <Range label={`How strong is your ${em.name.toLowerCase()}?`} value={level} onChange={setLevel} low="Barely there" high="Overwhelming" />
        <Reading title={here.length ? `At this strength: ${here.map(h => h[0]).join(', ')}` : em.name} color={em.color}>
          {here.filter(([n]) => ATLAS_NOTES[n]).map(([n]) => <p key={n}><b>{cap(n)}:</b> {ATLAS_NOTES[n]}.</p>)}
          <p><b>Usual trigger:</b> {em.trigger} {em.does}</p>
          <p><b>Helpful response:</b> {em.good} <b>Unhelpful:</b> {em.bad}</p>
          <p><b>To settle it:</b> {em.calm}</p>
        </Reading>
        <Hint>The ranges are approximate. The same word can feel milder or stronger for different people.</Hint>
      </Stage>
      <About
        how={['Pick the emotion, then slide to how strong it is to find a sharper word for it.', 'Catch it early: annoyance is much easier to work with than fury.', 'Look at the gap between trigger and response; that gap is where you get to choose.']}
        source="Paul Ekman and Eve Ekman’s Atlas of Emotions (2016), made at the request of the Dalai Lama. It maps five universal emotions, each with states of rising intensity, triggers and responses. The state names follow the Atlas; the intensity ranges here are approximate."
        caveat="Built on Ekman’s decades of research on universal facial expressions; whether there are exactly five or six basic emotions is still debated." />
    </>
  );
}

// ═════════════════════════ Anger iceberg ═════════════════════════

const UNDER: [string, number, number][] = [
  ['Hurt', 131, 104], ['Afraid', 211, 104],
  ['Embarrassed', 91, 132], ['Disappointed', 170, 132], ['Rejected', 249, 132],
  ['Lonely', 90, 160], ['Anxious', 170, 160], ['Ashamed', 250, 160],
  ['Tired', 85, 188], ['Overwhelmed', 170, 188], ['Guilty', 255, 188],
  ['Jealous', 85, 216], ['Helpless', 170, 216], ['Trapped', 255, 216],
  ['Disrespected', 91, 244], ['Grieving', 170, 244], ['Stressed', 249, 244],
  ['Insecure', 130, 272], ['Unheard', 210, 272],
];

export function AngerIceberg() {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (w: string) => setPicked(p => p.includes(w) ? p.filter(x => x !== w) : [...p, w]);
  const list = picked.map(w => w.toLowerCase());
  const said = list.length <= 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 320" label={`Anger iceberg. Anger shows above the water; ${picked.length ? `you marked ${picked.join(', ')} underneath` : 'tap the feelings that may be underneath'}.`} max="28rem">
          <rect x={0} y={80} width={340} height={240} fill={PAL[0]} fillOpacity={0.12} />
          <path d="M100,80 L240,80 L282,130 L310,200 L288,275 L215,305 L120,300 L48,260 L30,190 L60,120 Z" fill={BG} stroke={TEXT} strokeOpacity={0.35} strokeWidth={1.5} />
          <path d="M120,80 L145,38 L165,18 L188,34 L205,52 L222,80 Z" fill={BG} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1.5} />
          <line x1={0} x2={340} y1={80} y2={80} stroke={PAL[0]} strokeWidth={2} strokeDasharray="6 4" />
          <T x={170} y={62} size={14} weight={700}>Anger</T>
          <T x={334} y={30} size={9} anchor="end" opacity={0.7}>What others see</T>
          <T x={8} y={308} size={9} anchor="start" opacity={0.7}>What’s underneath</T>
          {UNDER.map(([w, x, y]) => {
            const on = picked.includes(w);
            return (
              <g key={w} {...pressable(w, () => toggle(w), on)}>
                <rect x={x - 37} y={y - 9.5} width={74} height={19} rx={9.5} fill={on ? PAL[0] : BG} fillOpacity={on ? 0.5 : 1} stroke={on ? TEXT : LINE} strokeWidth={on ? 1.5 : 1} />
                <T x={x} y={y} size={9.5} weight={on ? 700 : 400}>{w}</T>
              </g>
            );
          })}
        </Svg>
        {picked.length ? (
          <Reading title={`Under the anger: ${said}`} color={PAL[0]}>
            <p><b>Try saying:</b> “I’m angry, and underneath that I feel {said}.”</p>
            <p>The feeling underneath usually tells you what you need: rest, respect, reassurance, to be heard.</p>
            <button type="button" className="self-start text-xs underline opacity-80" onClick={() => setPicked([])}>Clear</button>
          </Reading>
        ) : (
          <Reading title="What is under the water?">
            <p>Think of a recent time you were angry. Tap every feeling that might have been there too.</p>
          </Reading>
        )}
        <Hint>Anger is often the visible tip. The softer feelings below are harder to show, but easier for others to respond to.</Hint>
      </Stage>
      <About
        how={['When you feel angry, pause and ask: “What else am I feeling?”', 'When someone is angry with you, wonder what is under their iceberg before you answer the tip.', 'Talking from the feeling underneath (“I felt ignored”) usually gets a calmer reply than talking from anger.']}
        source="A teaching picture widely used in counselling and parenting, popularised by the Gottman Institute. The idea that anger is often a “secondary” emotion covering hurt or fear comes from emotion-focused therapy."
        caveat="A helpful reflection tool, not a rule: sometimes anger is simply the right response to unfairness." />
    </>
  );
}

// ═════════════════════════ Feelings and needs (NVC) ═════════════════════════

const MET: [string, string[]][] = [
  ['affectionate', ['warm', 'tender', 'loving', 'friendly']],
  ['confident', ['open', 'safe', 'secure', 'empowered']],
  ['engaged', ['curious', 'absorbed', 'alert', 'interested']],
  ['excited', ['eager', 'energetic', 'lively', 'passionate']],
  ['exhilarated', ['thrilled', 'elated', 'radiant', 'blissful']],
  ['grateful', ['thankful', 'moved', 'appreciative', 'touched']],
  ['hopeful', ['optimistic', 'encouraged', 'expectant']],
  ['inspired', ['amazed', 'awed', 'full of wonder']],
  ['joyful', ['glad', 'happy', 'delighted', 'pleased', 'amused']],
  ['peaceful', ['calm', 'relaxed', 'content', 'centred', 'relieved']],
  ['refreshed', ['rested', 'renewed', 'revived']],
];
const UNMET: [string, string[]][] = [
  ['afraid', ['scared', 'worried', 'nervous', 'anxious', 'suspicious']],
  ['annoyed', ['irritated', 'frustrated', 'impatient', 'displeased']],
  ['angry', ['furious', 'enraged', 'resentful', 'livid']],
  ['aversion', ['hostile', 'disgusted', 'repulsed']],
  ['confused', ['puzzled', 'torn', 'lost', 'hesitant']],
  ['disconnected', ['numb', 'distant', 'withdrawn', 'bored']],
  ['disquiet', ['restless', 'uneasy', 'unsettled', 'troubled']],
  ['embarrassed', ['ashamed', 'self-conscious', 'guilty', 'flustered']],
  ['fatigue', ['tired', 'exhausted', 'burnt out', 'worn out']],
  ['pain', ['hurt', 'lonely', 'heartbroken', 'miserable']],
  ['sad', ['down', 'gloomy', 'disappointed', 'heavy']],
  ['tense', ['stressed', 'overwhelmed', 'jittery', 'edgy']],
  ['vulnerable', ['fragile', 'insecure', 'helpless', 'guarded']],
  ['yearning', ['longing', 'wistful', 'envious', 'pining']],
];
const NEEDS: [string, string[]][] = [
  ['connection', ['acceptance', 'belonging', 'closeness', 'respect', 'support', 'to be understood', 'warmth']],
  ['physical well-being', ['rest', 'food', 'safety', 'movement', 'touch']],
  ['honesty', ['authenticity', 'integrity', 'presence']],
  ['play', ['fun', 'humour', 'lightness']],
  ['peace', ['ease', 'order', 'harmony', 'beauty']],
  ['autonomy', ['choice', 'freedom', 'independence', 'space']],
  ['meaning', ['contribution', 'growth', 'purpose', 'competence', 'learning']],
];

export function FeelingsNeeds() {
  const [cat, setCat] = useState<{ met: boolean; i: number }>({ met: false, i: 11 });
  const [word, setWord] = useState<string | null>(null);
  const [need, setNeed] = useState<string | null>(null);
  const [saw, setSaw] = useState('');
  const [ask, setAsk] = useState('');
  const C = 200, CY = 190, R0 = 62, R1 = 172;
  const group = (cat.met ? MET : UNMET)[cat.i];
  const field = "w-full p-2 text-sm border border-border_color rounded-md bg-main_background outline-none focus:border-border_active";
  const pill = (on: boolean) => `px-2 py-0.5 text-xs rounded-full border ${on ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`;

  const ring = (list: [string, string[]][], met: boolean) => {
    const w = 180 / list.length;
    return list.map(([name], i) => {
      const a1 = met ? 90 - i * w : -90 - i * w, a0 = a1 - w, mid = a1 - w / 2, on = cat.met === met && cat.i === i;
      const [x, y] = polar(C, CY, (R0 + R1) / 2, mid);
      return (
        <g key={name} {...pressable(`${cap(name)} (needs ${met ? 'met' : 'not met'})`, () => { setCat({ met, i }); setWord(null); }, on)}>
          <path d={sector(C, CY, R0, R1, a0, a1)} fill={met ? PAL[2] : PAL[1]} fillOpacity={on ? 0.8 : 0.25} stroke={on ? TEXT : BG} strokeWidth={on ? 2 : 1.5} />
          <T x={x} y={y} size={10} weight={on ? 700 : 500} rotate={radialRot(mid)}>{name}</T>
        </g>
      );
    });
  };

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 400 380" label="Feelings wheel in two halves: feelings when needs are met, and when they are not met" max="30rem">
          {ring(MET, true)}
          {ring(UNMET, false)}
          <T x={C} y={CY - 9} size={12} weight={700}>Needs</T>
          <T x={C} y={CY + 8} size={8.5} opacity={0.75}>← not met · met →</T>
        </Svg>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-medium">1. Closer word for “{group[0]}”</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Feeling word">
            {[group[0], ...group[1]].map(w => <button key={w} type="button" className={pill(word === w)} aria-pressed={word === w} onClick={() => setWord(w)}>{w}</button>)}
          </div>
          <p className="font-medium pt-1">2. What need is behind it?</p>
          <div className="flex flex-col gap-1.5">
            {NEEDS.map(([g, list]) => (
              <div key={g} className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Needs: ${g}`}>
                <span className="text-xs opacity-60 w-full sm:w-32 shrink-0">{g}</span>
                {list.map(n => <button key={n} type="button" className={pill(need === n)} aria-pressed={need === n} onClick={() => setNeed(n)}>{n}</button>)}
              </div>
            ))}
          </div>
          <label className="flex flex-col gap-1 pt-1">
            <span className="font-medium">3. What happened? (just the facts, like a camera would record it)</span>
            <input className={field} value={saw} onChange={e => setSaw(e.target.value)} placeholder="you came home at 11 without calling" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium">4. What would you like to ask for?</span>
            <input className={field} value={ask} onChange={e => setAsk(e.target.value)} placeholder="send a quick message if you’ll be late" />
          </label>
        </div>
        <Reading title="Your sentence" color={cat.met ? PAL[2] : PAL[1]}>
          <p className="text-base">
            “When {saw.trim() || '…'}, I feel {word ?? group[0]}, because I {cat.met ? 'value' : 'need'} {need ?? '…'}.
            {cat.met ? ' Thank you.' : ` Would you be willing to ${ask.trim() || '…'}?`}”
          </p>
          <p className="text-xs opacity-75">Observation → feeling → need → request. Nothing you type here is saved.</p>
        </Reading>
      </Stage>
      <About
        how={['Before a hard conversation, fill in the four parts privately first.', 'Keep the observation free of judgement: “you were late three times this week”, not “you never care”.', 'A request can be refused; if it can’t be refused, it is a demand.', 'Use the green half to say thank you in a way that lands: what they did, how you felt, and which need it met.']}
        source="Marshall Rosenberg’s Nonviolent Communication (NVC, 1960s onward; book 1999). The feeling groups and needs here follow the Center for Nonviolent Communication’s feelings and needs inventories, shortened."
        caveat="A widely taught communication method with good practical results; formal research on it is limited." />
    </>
  );
}

// ═════════════════════════ Wheel of Life ═════════════════════════

const LIFE = ['Health', 'Work & career', 'Money', 'Family', 'Friends', 'Love & partner', 'Fun & rest', 'Growth & learning'];

export function WheelOfLife() {
  const [score, setScore] = useState([6, 7, 5, 8, 4, 6, 3, 5]);
  const C = 200, R = 150;
  const set = (i: number, v: number) => setScore(s => s.map((x, j) => j === i ? Math.max(1, Math.min(10, v)) : x));
  const a1 = (i: number) => 90 - 45 * i;
  const avg = score.reduce((a, b) => a + b, 0) / score.length;
  const lo = Math.min(...score), hi = Math.max(...score);
  const lowest = LIFE.filter((_, i) => score[i] === lo);

  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e); if (!p) return;
    const dx = p[0] - C, dy = C - p[1], r = Math.hypot(dx, dy);
    if (r > R + 6 || r < 4) return;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const i = Math.floor((((90 - deg) % 360) + 360) % 360 / 45);
    set(i, Math.ceil((r / R) * 10));
  };

  return (
    <>
      <Stage>
        <Svg viewBox="-56 0 512 400" label={`Wheel of life. ${LIFE.map((l, i) => `${l} ${score[i]}`).join(', ')}.`} max="34rem" onClick={onClick}>
          {LIFE.map((l, i) => (
            <path key={l} d={sector(C, C, 0, R, a1(i) - 45, a1(i))} fill={PAL[i]} fillOpacity={0.1} stroke={BG} strokeWidth={2} style={{ cursor: 'pointer' }} />
          ))}
          {[2, 4, 6, 8, 10].map(n => <circle key={n} cx={C} cy={C} r={(R * n) / 10} fill="none" stroke={LINE} strokeWidth={1} pointerEvents="none" />)}
          {LIFE.map((l, i) => (
            <path key={l} d={sector(C, C, 0, (R * score[i]) / 10, a1(i) - 45, a1(i))} fill={PAL[i]} fillOpacity={0.75} stroke={BG} strokeWidth={2} pointerEvents="none" />
          ))}
          {LIFE.map((l, i) => {
            const mid = a1(i) - 22.5, [x, y] = polar(C, C, R + 14, mid), c = Math.cos((mid * Math.PI) / 180);
            return <T key={l} x={x} y={y} size={11} weight={600} anchor={c > 0.1 ? 'start' : c < -0.1 ? 'end' : 'middle'}>{l} · {score[i]}</T>;
          })}
        </Svg>
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
          {LIFE.map((l, i) => (
            <label key={l} className="flex items-center gap-2 text-sm">
              <span aria-hidden="true" className="w-3 h-3 rounded-[2px] shrink-0" style={{ background: PAL[i] }} />
              <span className="w-32 shrink-0">{l}</span>
              <input type="range" min={1} max={10} value={score[i]} onChange={e => set(i, Number(e.target.value))} className="flex-1 accent-current" aria-label={`${l} score`} />
              <span className="w-5 text-right tabular-nums">{score[i]}</span>
            </label>
          ))}
        </div>
        <Reading title={`Average ${avg.toFixed(1)} out of 10 · ${hi - lo >= 4 ? 'a bumpy wheel' : 'a fairly round wheel'}`} color={PAL[lowest.length ? LIFE.indexOf(lowest[0]) : 0]}>
          <p>{hi - lo >= 4 ? 'Some areas are much lower than others; a wheel this shape gives a rough ride.' : 'Your areas are fairly even. Raising the whole wheel a little is the next step.'}</p>
          <p><b>Lowest:</b> {lowest.join(', ')} ({lo}/10).</p>
          <p><b>Try:</b> pick one low area and ask, “What would move this up by just one point this month?”</p>
        </Reading>
        <Hint>Tap inside a slice to set its score (centre = 1, edge = 10), or use the sliders.</Hint>
      </Stage>
      <About
        how={['Score each area by how satisfied you feel, not by how others would rate it.', 'Redo it every few months and compare the shapes.', 'Rename the areas if they don’t fit your life: spirituality, home, community…']}
        source="Usually credited to Paul J. Meyer, founder of the Success Motivation Institute, in the 1960s. Now a standard exercise in life coaching."
        caveat="A self-reflection exercise, not a measurement. Scores depend a lot on your mood on the day." />
    </>
  );
}
