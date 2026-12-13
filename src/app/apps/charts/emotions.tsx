import { useMemo, useState } from "react";
import { About, Hint, LINE, PAL, Pick, Range, Reading, Stage, Svg, T, TEXT, polar, pressable, sector } from "./ui";

// ═════════════════════════ Flow channels ═════════════════════════

const FLOW = [
  { id: 'control', name: 'Control', angle: 0, text: 'Confident and comfortable: the task is well within your skill.', tip: 'Raise the challenge a little (a tighter deadline, a harder version) to move into flow.' },
  { id: 'flow', name: 'Flow', angle: 45, text: 'Fully absorbed: high challenge met by high skill. Time seems to disappear.', tip: 'Protect it: silence notifications and keep going while it lasts.' },
  { id: 'arousal', name: 'Arousal', angle: 90, text: 'Alert, focused and stretched. You are learning fast.', tip: 'Build a little more skill and this turns into flow.' },
  { id: 'anxiety', name: 'Anxiety', angle: 135, text: 'The challenge is far beyond your current skill.', tip: 'Lower the challenge (break it into smaller steps) or get help and training.' },
  { id: 'worry', name: 'Worry', angle: 180, text: 'A moderate challenge, but your skill feels too low for it.', tip: 'Practise the basics, or ask someone to show you how.' },
  { id: 'apathy', name: 'Apathy', angle: 225, text: 'Low challenge and low skill: nothing pulls you in.', tip: 'Pick something that matters to you and raise both the challenge and the skill.' },
  { id: 'boredom', name: 'Boredom', angle: 270, text: 'The task is too easy for what you can do.', tip: 'Add challenge: a goal, a time limit, a harder variant, or teach someone.' },
  { id: 'relaxation', name: 'Relaxation', angle: 315, text: 'Very skilled, low challenge: pleasant and restful.', tip: 'Fine for recovery. For growth, raise the challenge.' },
];

/** Where a ray from the centre at a math angle meets the edge of a box. */
function toEdge(cx: number, cy: number, x0: number, y0: number, x1: number, y1: number, deg: number): [number, number] {
  const dx = Math.cos((deg * Math.PI) / 180), dy = -Math.sin((deg * Math.PI) / 180);
  const ts = [dx > 1e-9 ? (x1 - cx) / dx : Infinity, dx < -1e-9 ? (x0 - cx) / dx : Infinity, dy > 1e-9 ? (y1 - cy) / dy : Infinity, dy < -1e-9 ? (y0 - cy) / dy : Infinity];
  const t = Math.min(...ts);
  return [cx + t * dx, cy + t * dy];
}

export function FlowChart() {
  const [skill, setSkill] = useState(70);
  const [challenge, setChallenge] = useState(75);
  const X0 = 52, X1 = 292, Y0 = 8, Y1 = 248, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
  const angle = (Math.atan2(challenge - 50, skill - 50) * 180) / Math.PI;
  const zone = FLOW[((Math.round(((angle + 360) % 360) / 45) % 8) + 8) % 8];
  const centre = Math.hypot(challenge - 50, skill - 50) < 6;
  const px = X0 + (skill / 100) * (X1 - X0), py = Y1 - (challenge / 100) * (Y1 - Y0);
  const pick = (id: string) => {
    const z = FLOW.find(f => f.id === id)!;
    setSkill(Math.round(50 + 38 * Math.cos((z.angle * Math.PI) / 180)));
    setChallenge(Math.round(50 + 38 * Math.sin((z.angle * Math.PI) / 180)));
  };

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 300 290" label={`Flow channels chart. You are in ${zone.name}.`}>
          {FLOW.map((z, i) => {
            const pts: string[] = [`${cx},${cy}`];
            for (let a = z.angle - 22.5; a <= z.angle + 22.5 + 1e-6; a += 1.5) pts.push(toEdge(cx, cy, X0, Y0, X1, Y1, a).join(','));
            const [lx, ly] = polar(cx, cy, z.id === 'flow' || z.id === 'anxiety' || z.id === 'apathy' || z.id === 'relaxation' ? 95 : 80, z.angle);
            const on = z.id === zone.id && !centre;
            return (
              <g key={z.id} {...pressable(`${z.name}: ${z.text}`, () => pick(z.id), on)}>
                <polygon points={pts.join(' ')} fill={PAL[i]} fillOpacity={on ? 0.75 : 0.35} stroke="rgba(var(--main_background))" strokeWidth={2} />
                <T x={lx} y={ly} size={13} weight={on ? 700 : 600} rotate={z.id === 'anxiety' ? 45 : z.id === 'flow' ? -45 : z.id === 'apathy' ? -45 : z.id === 'relaxation' ? 45 : 0}>{z.name}</T>
              </g>
            );
          })}
          <circle cx={px} cy={py} r={7} fill={TEXT} stroke="rgba(var(--main_background))" strokeWidth={2.5} pointerEvents="none" />
          <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke={TEXT} strokeWidth={1} />
          <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke={TEXT} strokeWidth={1} />
          {['Low', 'Medium', 'High'].map((l, i) => (
            <g key={l}>
              <T x={X0 + 40 + i * 80} y={Y1 + 12} size={10} opacity={0.7}>{l}</T>
              <T x={X0 - 10} y={Y1 - 40 - i * 80} size={10} opacity={0.7} rotate={-90}>{l}</T>
            </g>
          ))}
          <T x={cx} y={Y1 + 30} size={11} weight={600}>Skill level</T>
          <T x={16} y={cy} size={11} weight={600} rotate={-90}>Challenge level</T>
        </Svg>
        <div className="grid sm:grid-cols-2 gap-4">
          <Range label="Your skill at this task" value={skill} onChange={setSkill} low="Low" high="High" />
          <Range label="How challenging it is" value={challenge} onChange={setChallenge} low="Low" high="High" />
        </div>
        <Reading title={centre ? 'Right in the middle' : `You are in: ${zone.name}`} color={centre ? undefined : PAL[FLOW.indexOf(zone)]}>
          {centre
            ? <p>Average challenge and average skill: no strong pull either way. Move either slider to see where a change would take you.</p>
            : <><p>{zone.text}</p><p><b>Try:</b> {zone.tip}</p></>}
        </Reading>
        <Hint>Tap a zone or move the sliders. Think of one specific task, not your whole life.</Hint>
      </Stage>
      <About
        how={['Pick one task you do often and place it by skill and challenge.', 'Bored? Raise the challenge. Anxious? Build skill or shrink the task.', 'Flow is most likely with clear goals, quick feedback and no interruptions.']}
        source="Mihaly Csikszentmihalyi’s flow research (Flow, 1990; Finding Flow, 1997), using the eight-channel model by Fausto Massimini and Massimo Carli (1988). The centre is your own average level of challenge and skill."
        caveat="Well supported as a description of flow experiences. The exact borders between zones are a simplification." />
    </>
  );
}

// ═════════════════════════ Plutchik’s wheel ═════════════════════════

const PLUTCHIK = [
  { id: 'joy', mild: 'serenity', intense: 'ecstasy', color: PAL[3], purpose: 'You gained something you value: it pushes you to repeat and share it.' },
  { id: 'trust', mild: 'acceptance', intense: 'admiration', color: PAL[2], purpose: 'Bonding: it helps you rely on and cooperate with others.' },
  { id: 'fear', mild: 'apprehension', intense: 'terror', color: PAL[5], purpose: 'Danger: it prepares you to protect yourself or escape.' },
  { id: 'surprise', mild: 'distraction', intense: 'amazement', color: PAL[0], purpose: 'Something unexpected: it stops you so you can take in what is new.' },
  { id: 'sadness', mild: 'pensiveness', intense: 'grief', color: PAL[6], purpose: 'Loss: it slows you down to take it in and draws support from others.' },
  { id: 'disgust', mild: 'boredom', intense: 'loathing', color: PAL[4], purpose: 'Something harmful or wrong: it makes you reject it.' },
  { id: 'anger', mild: 'annoyance', intense: 'rage', color: PAL[7], purpose: 'An obstacle or injustice: it gives you energy to push back.' },
  { id: 'anticipation', mild: 'interest', intense: 'vigilance', color: PAL[1], purpose: 'Something coming: it makes you explore and plan.' },
];
const DYADS = ['love', 'submission', 'awe', 'disapproval', 'remorse', 'contempt', 'aggressiveness', 'optimism'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function PlutchikWheel() {
  const [sel, setSel] = useState<{ i: number; ring: 0 | 1 | 2 }>({ i: 0, ring: 1 });
  const C = 200, R = [0, 62, 114, 158];
  const e = PLUTCHIK[sel.i];
  const words = [e.intense, e.id, e.mild];
  const opposite = PLUTCHIK[(sel.i + 4) % 8];

  return (
    <>
      <Stage>
        <Svg viewBox="-26 0 452 400" label="Plutchik’s wheel of emotions" max="30rem">
          {PLUTCHIK.map((p, i) => {
            const mid = 90 - 45 * i;
            return [0, 1, 2].map(ring => {
              const r0 = R[ring], r1 = R[ring + 1], word = [p.intense, p.id, p.mild][ring];
              const on = sel.i === i && sel.ring === ring;
              const [lx, ly] = polar(C, C, ring === 0 ? 37 : (r0 + r1) / 2, mid);
              const m = ((mid + 540) % 360) - 180; // normalise to [-180, 180)
              const left = m > 90 || m < -90;
              // Inner ring: along the radius (more room that way). Outer rings: along the arc, flipped on the bottom half so text never reads upside down.
              const rot = ring === 0 ? (m === 90 || m === -90 ? 0 : left ? -m + 180 : -m) : (m < 0 ? 90 - m - 180 : 90 - m);
              return (
                <g key={`${p.id}-${ring}`} {...pressable(`${cap(word)} (${p.id}, ${['intense', 'basic', 'mild'][ring]})`, () => setSel({ i, ring: ring as 0 | 1 | 2 }), on)}>
                  <path d={sector(C, C, r0, r1, mid - 21.5, mid + 21.5)} fill={p.color} fillOpacity={on ? 0.95 : [0.7, 0.45, 0.2][ring]}
                    stroke={on ? TEXT : 'none'} strokeWidth={on ? 2 : 0} />
                  <T x={lx} y={ly} size={ring === 1 ? 10.5 : ring === 0 ? 9 : 10} weight={ring === 1 ? 700 : 500} rotate={rot}>{word}</T>
                </g>
              );
            });
          })}
          {DYADS.map((d, i) => {
            const [x, y] = polar(C, C, 178, 90 - 45 * i - 22.5);
            return <T key={d} x={x} y={y} size={10} opacity={0.75}>{d}</T>;
          })}
        </Svg>
        <Reading title={cap(words[sel.ring])} color={e.color}>
          <p>Part of the <b>{e.id}</b> family: {e.mild} (mild) → {e.id} → {e.intense} (intense).</p>
          <p>{e.purpose}</p>
          <p><b>Opposite:</b> {opposite.id} ({opposite.mild} → {opposite.intense}).</p>
          <p><b>Mixes with its neighbours:</b> {cap(DYADS[(sel.i + 7) % 8])} ({PLUTCHIK[(sel.i + 7) % 8].id} + {e.id}) and {DYADS[sel.i]} ({e.id} + {PLUTCHIK[(sel.i + 1) % 8].id}).</p>
        </Reading>
        <Hint>Tap any petal. The centre is the most intense; colours fade as the feeling gets milder.</Hint>
      </Stage>
      <About
        how={['Find the word closest to how you feel, then look one ring in or out: are you annoyed, angry or enraged?', 'A mixed feeling is often two neighbours: love is joy plus trust, contempt is disgust plus anger.', 'Emotions opposite each other on the wheel rarely happen at the same moment.']}
        source="Robert Plutchik’s psycho-evolutionary theory of emotion (1980): eight basic emotions, each with a survival purpose, arranged with opposites across the wheel. The mixes between petals are his “primary dyads”."
        caveat="A widely used and helpful map for naming feelings. Scientists still disagree on whether there is a fixed set of basic emotions." />
    </>
  );
}

// ═════════════════════════ Circumplex of affect ═════════════════════════

const AFFECT: [string, number][] = [
  ['alert', 80], ['excited', 52], ['delighted', 30], ['happy', 12], ['content', 345], ['serene', 325], ['relaxed', 305], ['calm', 285],
  ['tired', 260], ['bored', 238], ['depressed', 217], ['sad', 198], ['upset', 165], ['stressed', 145], ['nervous', 125], ['tense', 102],
];
const QUAD = [
  { name: 'High energy, pleasant', color: PAL[3], tip: 'Great for action and creativity. Channel it into something you care about.' },
  { name: 'High energy, unpleasant', color: PAL[7], tip: 'Bring the energy down first: slow out-breaths, a walk, cold water, then deal with the cause.' },
  { name: 'Low energy, unpleasant', color: PAL[0], tip: 'Gently raise energy: light, movement, a shower, food, or a message to someone.' },
  { name: 'Low energy, pleasant', color: PAL[2], tip: 'Good for rest and reflection. Enjoy it; it is what recovery feels like.' },
];

export function Circumplex() {
  const [pt, setPt] = useState<{ v: number; a: number } | null>(null);
  const C = 170, R = 112;
  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget, p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const m = svg.getScreenCTM(); if (!m) return;
    const q = p.matrixTransform(m.inverse());
    let v = (q.x - C) / R, a = (C - q.y) / R;
    const d = Math.hypot(v, a); if (d > 1) { v /= d; a /= d; }
    setPt({ v, a });
  };
  const reading = useMemo(() => {
    if (!pt) return null;
    const ang = ((Math.atan2(pt.a, pt.v) * 180) / Math.PI + 360) % 360;
    const near = [...AFFECT].sort((x, y) => Math.min(Math.abs(x[1] - ang), 360 - Math.abs(x[1] - ang)) - Math.min(Math.abs(y[1] - ang), 360 - Math.abs(y[1] - ang))).slice(0, 2);
    const q = QUAD[pt.a >= 0 ? (pt.v >= 0 ? 0 : 1) : (pt.v < 0 ? 2 : 3)];
    const strength = Math.hypot(pt.v, pt.a);
    return { near, q, strength };
  }, [pt]);

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 340" label="Circumplex model of affect: pleasantness across, energy up and down" onClick={onClick}>
          {[[0, 90, 0], [90, 180, 1], [180, 270, 2], [270, 360, 3]].map(([a0, a1, i]) => (
            <path key={i} d={sector(C, C, 0, R, a0, a1)} fill={QUAD[i].color} fillOpacity={reading?.q === QUAD[i] ? 0.4 : 0.18} />
          ))}
          <circle cx={C} cy={C} r={R} fill="none" stroke={LINE} strokeWidth={1} />
          <line x1={C - R} y1={C} x2={C + R} y2={C} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1} />
          <line x1={C} y1={C - R} x2={C} y2={C + R} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1} />
          {AFFECT.map(([w, a]) => {
            const [x, y] = polar(C, C, R + 10, a);
            const c = Math.cos((a * Math.PI) / 180);
            return <T key={w} x={x} y={y} size={10.5} anchor={c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle'}>{w}</T>;
          })}
          <T x={C + R - 4} y={C - 9} size={9} anchor="end" opacity={0.6}>pleasant →</T>
          <T x={C - R + 4} y={C - 9} size={9} anchor="start" opacity={0.6}>← unpleasant</T>
          <T x={C + 6} y={C - R + 10} size={9} anchor="start" opacity={0.6}>high energy</T>
          <T x={C + 6} y={C + R - 10} size={9} anchor="start" opacity={0.6}>low energy</T>
          {pt && <circle cx={C + pt.v * R} cy={C - pt.a * R} r={7} fill={TEXT} stroke="rgba(var(--main_background))" strokeWidth={2.5} pointerEvents="none" />}
        </Svg>
        {reading ? (
          <Reading title={`${reading.q.name}: close to “${reading.near[0][0]}” and “${reading.near[1][0]}”`} color={reading.q.color}>
            <p>{reading.strength > 0.66 ? 'A strong feeling.' : reading.strength > 0.33 ? 'A moderate feeling.' : 'A mild feeling, close to neutral.'}</p>
            <p><b>Try:</b> {reading.q.tip}</p>
          </Reading>
        ) : <Reading title="Tap where you are right now">Across: how pleasant it feels. Up and down: how much energy you have. The further from the centre, the stronger the feeling.</Reading>}
      </Stage>
      <About
        how={['Two quick questions place almost any mood: how pleasant, and how much energy?', 'To shift a mood, it is often easier to change energy first (move, rest, breathe) than to change pleasantness directly.', 'The same idea is behind the “mood meter” used in schools and apps.']}
        source="James A. Russell’s circumplex model of affect (1980). Word positions here are approximate and follow his figure."
        caveat="One of the best-supported ways to describe moods. Some emotions with the same position (fear and anger) still feel very different." />
    </>
  );
}

// ═════════════════════════ Yerkes–Dodson ═════════════════════════

const hard = (x: number) => Math.exp(-(((x - 0.38) / 0.22) ** 2));
const easy = (x: number) => 0.97 * Math.exp(-(((x - 0.64) / 0.34) ** 2));

export function YerkesDodson() {
  const [arousal, setArousal] = useState(45);
  const X0 = 46, X1 = 300, Y0 = 14, Y1 = 186;
  const sx = (x: number) => X0 + x * (X1 - X0), sy = (y: number) => Y1 - y * (Y1 - Y0);
  const path = (f: (x: number) => number) => Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${sx(i / 100).toFixed(1)},${sy(f(i / 100)).toFixed(1)}`).join('');
  const a = arousal / 100;
  const state = a < 0.22 ? { name: 'Under-stimulated', text: 'Sluggish, bored or distracted. Performance is low on every kind of task.', tip: 'Add a little pressure: a deadline, music, standing up, a small bet with a friend.' }
    : a < 0.5 ? { name: 'The sweet spot for hard tasks', text: 'Alert but calm: the best state for complex, new or creative work.', tip: 'Do your hardest thinking now.' }
      : a < 0.75 ? { name: 'Energised', text: 'Good for simple, familiar or physical tasks, but complex work starts to suffer.', tip: 'Pick routine or practised tasks, or bring your arousal down before hard thinking.' }
        : { name: 'Over-aroused', text: 'Stressed or panicky: mistakes go up, even on easy tasks.', tip: 'Calm down first: slow breathing, a short walk, break the task into one small step.' };

  return (
    <>
      <Stage>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Legend">
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="inline-block w-3 h-[3px] rounded-full" style={{ background: PAL[0] }} />Hard or new task</li>
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="inline-block w-3 h-[3px] rounded-full" style={{ background: PAL[1] }} />Simple or well-practised task</li>
        </ul>
        <Svg viewBox="0 0 310 214" label={`Yerkes–Dodson curves. At this arousal, hard-task performance is ${Math.round(hard(a) * 100)}% and simple-task performance ${Math.round(easy(a) * 100)}%.`} max="30rem">
          {[0, 0.5, 1].map(t => <line key={t} x1={X0} x2={X1} y1={sy(t)} y2={sy(t)} stroke={LINE} strokeOpacity={0.5} strokeWidth={1} />)}
          <path d={path(hard)} fill="none" stroke={PAL[0]} strokeWidth={2} strokeLinecap="round" />
          <path d={path(easy)} fill="none" stroke={PAL[1]} strokeWidth={2} strokeLinecap="round" />
          <line x1={sx(a)} x2={sx(a)} y1={Y0} y2={Y1} stroke={TEXT} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="6 4" />
          <circle cx={sx(a)} cy={sy(hard(a))} r={5} fill={PAL[0]} stroke="rgba(var(--main_background))" strokeWidth={2} />
          <circle cx={sx(a)} cy={sy(easy(a))} r={5} fill={PAL[1]} stroke="rgba(var(--main_background))" strokeWidth={2} />
          <T x={sx(0.25) - 8} y={sy(hard(0.25))} size={10} anchor="end" opacity={0.85}>hard task</T>
          <T x={sx(0.8) + 8} y={sy(easy(0.8)) - 4} size={10} anchor="start" opacity={0.85}>simple task</T>
          <T x={X0 - 6} y={sy(1)} size={9} anchor="end" opacity={0.6}>High</T>
          <T x={X0 - 6} y={sy(0)} size={9} anchor="end" opacity={0.6}>Low</T>
          <T x={14} y={(Y0 + Y1) / 2} size={10} weight={600} rotate={-90}>Performance</T>
          <T x={(X0 + X1) / 2} y={Y1 + 18} size={10} weight={600}>Arousal (stress, pressure, energy) →</T>
        </Svg>
        <Range label="How keyed-up are you right now?" value={arousal} onChange={setArousal} low="Sleepy, flat" high="Panicky" />
        <Reading title={state.name}>
          <p>{state.text}</p>
          <p className="tabular-nums">Hard task: about {Math.round(hard(a) * 100)}% of your best · simple task: about {Math.round(easy(a) * 100)}%.</p>
          <p><b>Try:</b> {state.tip}</p>
        </Reading>
      </Stage>
      <About
        how={['Some stress helps: it is the push of a deadline. Too much makes you worse.', 'Match the task to your state: hard thinking when alert and calm, routine work when wired or tired.', 'If you are over the peak, calming down will improve your work more than trying harder.']}
        source="Robert Yerkes and John Dodson (1908) found that mice learned an easy discrimination best with strong stimulation but a difficult one best with moderate stimulation. The “inverted U” was popularised later."
        caveat="A useful rule of thumb with mixed evidence; the exact curves differ by person and task. The shapes drawn here are illustrative." />
    </>
  );
}

// ═════════════════════════ Window of tolerance ═════════════════════════

const WINDOW = {
  hyper: { name: 'Hyperarousal', color: PAL[7], signs: 'Fight or flight: anxious, angry, panicky, racing heart and thoughts, overwhelmed, can’t sit still.', help: ['Breathe out longer than you breathe in.', 'Cold water on the face or hands.', 'Walk, shake out your arms, push against a wall.', 'Name five things you can see.'] },
  window: { name: 'Window of tolerance', color: PAL[2], signs: 'You can feel and think at the same time: present, curious, able to cope and connect, even when things are hard.', help: ['Widen the window over time with sleep, exercise and good relationships.', 'Mindfulness and therapy both help the window grow.'] },
  hypo: { name: 'Hypoarousal', color: PAL[0], signs: 'Shutdown: numb, flat, foggy, spaced out, exhausted, disconnected, “can’t be bothered”.', help: ['Gentle movement: stand up, stretch, walk.', 'Strong sensations: a sour sweet, mint, cold drink, loud music.', 'Reach out to someone, even by text.'] },
} as const;
type WinId = keyof typeof WINDOW;

export function WindowOfTolerance() {
  const [state, setState] = useState<WinId>('window');
  const bands: { id: WinId; y0: number; y1: number }[] = [{ id: 'hyper', y0: 10, y1: 62 }, { id: 'window', y0: 62, y1: 138 }, { id: 'hypo', y0: 138, y1: 190 }];
  // A day that mostly stays in the window, with one spike up and one dip down.
  const wave = Array.from({ length: 121 }, (_, i) => {
    const x = i / 120;
    const base = 105 + 15 * Math.sin(x * 12);
    const spike = -85 * Math.exp(-(((x - 0.5) / 0.05) ** 2));
    const dip = 62 * Math.exp(-(((x - 0.8) / 0.05) ** 2));
    return `${i ? 'L' : 'M'}${(20 + x * 290).toFixed(1)},${(base + spike + dip).toFixed(1)}`;
  }).join('');
  const s = WINDOW[state];

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 200" label="Window of tolerance: hyperarousal above, the window in the middle, hypoarousal below" max="30rem">
          {bands.map(b => (
            <g key={b.id} {...pressable(WINDOW[b.id].name, () => setState(b.id), state === b.id)}>
              <rect x={10} y={b.y0} width={300} height={b.y1 - b.y0} fill={WINDOW[b.id].color} fillOpacity={state === b.id ? 0.4 : 0.15} />
              <T x={18} y={b.y0 + 12} size={10.5} weight={700} anchor="start">{WINDOW[b.id].name}</T>
            </g>
          ))}
          <line x1={10} x2={310} y1={62} y2={62} stroke={TEXT} strokeOpacity={0.5} strokeDasharray="6 4" strokeWidth={1.5} />
          <line x1={10} x2={310} y1={138} y2={138} stroke={TEXT} strokeOpacity={0.5} strokeDasharray="6 4" strokeWidth={1.5} />
          <path d={wave} fill="none" stroke={TEXT} strokeWidth={2} strokeLinecap="round" pointerEvents="none" />
        </Svg>
        <Pick label="Where are you now?" value={state} onChange={setState}
          options={[{ id: 'hyper', label: 'Wired, overwhelmed' }, { id: 'window', label: 'Okay, able to cope' }, { id: 'hypo', label: 'Numb, shut down' }]} />
        <Reading title={s.name} color={s.color}>
          <p>{s.signs}</p>
          <ul className="list-disc pl-5">{s.help.map(h => <li key={h}>{h}</li>)}</ul>
        </Reading>
        <Hint>The line is a day: mostly inside the window, with one spike (an argument) and one crash (exhaustion).</Hint>
      </Stage>
      <About
        how={['Notice which way you leave the window: some people go up (panic, anger), others go down (numb, shut off).', 'First get back into the window, then solve the problem. Thinking clearly is very hard outside it.', 'Stress, poor sleep and old trauma narrow the window; safety, rest and support widen it.']}
        source="Daniel J. Siegel, The Developing Mind (1999). Widely used in trauma-informed therapy, including by Pat Ogden."
        caveat="A clinical teaching model rather than a measured scale, but a very practical one." />
    </>
  );
}

// ═════════════════════════ Change curve ═════════════════════════

const STAGES = [
  { id: 'denial', name: 'Denial', x: 0.14, y: 0.6, says: '“This isn’t happening.”', help: 'Give it time; gentle, clear facts help more than pressure.' },
  { id: 'anger', name: 'Anger', x: 0.31, y: 0.42, says: '“Why me? It’s not fair.”', help: 'Let it be heard and let it out safely: talk, write, move.' },
  { id: 'bargaining', name: 'Bargaining', x: 0.46, y: 0.3, says: '“If only… What if I…?”', help: 'Notice what can and can’t change, and focus on the first.' },
  { id: 'depression', name: 'Depression', x: 0.6, y: 0.16, says: '“What’s the point?”', help: 'Lean on people, keep small routines, rest. Seek help if it lasts or deepens.' },
  { id: 'acceptance', name: 'Acceptance', x: 0.8, y: 0.52, says: '“It happened. I can go on.”', help: 'Set new goals and notice what you have learned.' },
];

/** Smooth curve through points (Catmull–Rom converted to Bézier). */
function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function ChangeCurve() {
  const [sel, setSel] = useState('depression');
  const X0 = 30, X1 = 300, Y0 = 20, Y1 = 190;
  const sx = (x: number) => X0 + x * (X1 - X0), sy = (y: number) => Y1 - y * (Y1 - Y0);
  const pts: [number, number][] = [[sx(0), sy(0.62)], ...STAGES.map(s => [sx(s.x), sy(s.y)] as [number, number]), [sx(1), sy(0.78)]];
  const s = STAGES.find(x => x.id === sel)!;

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 310 214" label="The change curve: mood dips through denial, anger, bargaining and depression, then rises with acceptance" max="30rem">
          <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke={TEXT} strokeWidth={1} />
          <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke={TEXT} strokeWidth={1} />
          <path d={smooth(pts)} fill="none" stroke={PAL[0]} strokeWidth={2.5} strokeLinecap="round" />
          <T x={sx(0.02)} y={sy(0.62) - 12} size={9} anchor="start" opacity={0.6}>The change</T>
          <T x={sx(1)} y={sy(0.78) - 12} size={9} anchor="end" opacity={0.6}>New normal</T>
          {STAGES.map((st, i) => (
            <g key={st.id} {...pressable(`${st.name}: ${st.says}`, () => setSel(st.id), sel === st.id)}>
              <circle cx={sx(st.x)} cy={sy(st.y)} r={14} fill="transparent" />
              <circle cx={sx(st.x)} cy={sy(st.y)} r={sel === st.id ? 7 : 5} fill={sel === st.id ? TEXT : PAL[0]} stroke="rgba(var(--main_background))" strokeWidth={2} />
              {/* Labels sit where the curve is not: below on the way down, up-left once it rises. */}
              <T x={sx(st.x) + [0, 0, 9, 0, -9][i]} y={sy(st.y) + [16, 16, -10, 17, -9][i]} anchor={i === 2 ? 'start' : i === 4 ? 'end' : 'middle'}
                size={10} weight={sel === st.id ? 700 : 500}>{st.name}</T>
            </g>
          ))}
          <T x={12} y={(Y0 + Y1) / 2} size={10} weight={600} rotate={-90}>Mood and energy</T>
          <T x={(X0 + X1) / 2} y={Y1 + 14} size={10} weight={600}>Time →</T>
        </Svg>
        <Pick label="Stage" value={sel} onChange={setSel} options={STAGES.map(x => ({ id: x.id, label: x.name }))} />
        <Reading title={s.name}>
          <p><i>{s.says}</i></p>
          <p><b>What helps:</b> {s.help}</p>
        </Reading>
        <Hint>Use it for loss, a breakup, a move, a new job or any big change, not only grief.</Hint>
      </Stage>
      <About
        how={['Name where you are, without judging it: each stage is a normal reaction.', 'Expect to move back and forth; the path is rarely a smooth curve.', 'Leaders use it to support teams through change: people need different help at different points.']}
        source="Elisabeth Kübler-Ross, On Death and Dying (1969), described five stages seen in dying patients. Organisations later turned them into the “change curve”."
        caveat="Kübler-Ross herself said the stages are not a fixed sequence, and research does not support everyone passing through them in order. Use it as a vocabulary, not a timetable." />
    </>
  );
}
