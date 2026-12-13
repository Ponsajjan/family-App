import { useState } from "react";
import { About, Hint, LINE, PAL, Pick, Range, Reading, Stage, Svg, T, TEXT, btn, pressable } from "./ui";

// ═════════════════════════ Maslow ═════════════════════════

const MASLOW = [
  { id: 'self', name: 'Self-actualisation', items: 'Growth, creativity, purpose, becoming who you can be', ask: 'Am I growing toward something that matters to me?' },
  { id: 'esteem', name: 'Esteem', items: 'Respect, recognition, confidence, achievement', ask: 'Do I feel capable and respected?' },
  { id: 'love', name: 'Love and belonging', items: 'Friends, family, intimacy, community', ask: 'Do I have people I feel close to?' },
  { id: 'safety', name: 'Safety', items: 'Security, health, steady income, a stable home', ask: 'Do I feel safe and secure?' },
  { id: 'body', name: 'Physiological', items: 'Food, water, sleep, warmth, rest', ask: 'Am I eating, sleeping and resting enough?' },
];

export function Maslow() {
  const [sel, setSel] = useState('love');
  const top = 12, base = 252, L = 20, Rr = 300, H = (base - top) / 5;
  const halfAt = (y: number) => ((y - top) / (base - top)) * ((Rr - L) / 2);
  const m = MASLOW.find(x => x.id === sel)!;
  const i = MASLOW.indexOf(m);
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 262" label="Maslow’s hierarchy of needs as a pyramid">
          {MASLOW.map((lv, k) => {
            const y0 = top + k * H, y1 = y0 + H, cx = (L + Rr) / 2;
            const pts = [[cx - halfAt(y0), y0], [cx + halfAt(y0), y0], [cx + halfAt(y1), y1], [cx - halfAt(y1), y1]].map(p => p.join(',')).join(' ');
            const on = lv.id === sel;
            return (
              <g key={lv.id} {...pressable(lv.name, () => setSel(lv.id), on)}>
                <polygon points={pts} fill={PAL[4 - k]} fillOpacity={on ? 0.75 : 0.3} stroke="rgba(var(--main_background))" strokeWidth={2.5} />
                <T x={cx} y={(y0 + y1) / 2 + (k === 0 ? 8 : 0)} size={k === 0 ? 9 : 11.5} weight={on ? 700 : 600}>{k === 0 ? 'Self-' : lv.name}</T>
                {k === 0 && <T x={cx} y={(y0 + y1) / 2 + 19} size={9} weight={on ? 700 : 600}>actualisation</T>}
              </g>
            );
          })}
        </Svg>
        <Reading title={m.name} color={PAL[4 - i]}>
          <p>{m.items}.</p>
          <p><b>Ask yourself:</b> {m.ask}</p>
          <p className="text-xs opacity-80">{i >= 1 ? 'A “deficiency” need: you notice it most when it’s missing.' : 'A “growth” need: it keeps drawing you on once the others are reasonably met.'}</p>
        </Reading>
        <Hint>Tap a level. When life feels off, check from the bottom up: sleep and safety before purpose.</Hint>
      </Stage>
      <About
        how={['Check the base first: tiredness, hunger or money worries make higher needs much harder.', 'Use it with others too: a stressed colleague may need safety before praise.', 'Needs overlap; you don’t have to finish one level before working on the next.']}
        source="Abraham Maslow, “A Theory of Human Motivation” (1943) and Motivation and Personality (1954). Late in life he added self-transcendence (serving something beyond yourself)."
        caveat="Maslow never drew a pyramid; management writers did, later. Research supports the needs themselves but not a strict order: people seek love and meaning even when basic needs are unmet." />
    </>
  );
}

// ═════════════════════════ Ikigai ═════════════════════════

const CIRCLES = [
  { key: 1, name: 'What you love', cx: 170, cy: 108, color: PAL[4] },
  { key: 2, name: 'What you are good at', cx: 108, cy: 170, color: PAL[0] },
  { key: 4, name: 'What the world needs', cx: 232, cy: 170, color: PAL[2] },
  { key: 8, name: 'What you can be paid for', cx: 170, cy: 232, color: PAL[3] },
];
const CR = 88;
const IKIGAI: Record<number, { name: string; text: string }> = {
  15: { name: 'Ikigai', text: 'All four overlap: a reason to get up in the morning.' },
  3: { name: 'Passion', text: 'You love it and you’re good at it.' },
  5: { name: 'Mission', text: 'You love it and the world needs it.' },
  12: { name: 'Vocation', text: 'The world needs it and you can be paid for it.' },
  10: { name: 'Profession', text: 'You’re good at it and you can be paid for it.' },
  7: { name: 'Passion + mission', text: 'Delight and fullness, but no wealth.' },
  11: { name: 'Passion + profession', text: 'Satisfaction, but a feeling of uselessness.' },
  14: { name: 'Profession + vocation', text: 'Comfortable, but a feeling of emptiness.' },
  13: { name: 'Mission + vocation', text: 'Excitement and complacency, but a sense of uncertainty.' },
  1: { name: 'Love only', text: 'A hobby. Worth keeping for its own sake.' },
  2: { name: 'Skill only', text: 'A talent you aren’t using for anything yet.' },
  4: { name: 'Need only', text: 'Something needed that you neither love nor do well.' },
  8: { name: 'Pay only', text: 'A job for the money. Fine for a while; look for something you can add.' },
  0: { name: 'None yet', text: 'Tick what is true for one activity, or tap the chart.' },
};

export function Ikigai() {
  const [mask, setMask] = useState(3);
  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget, p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const m = svg.getScreenCTM(); if (!m) return;
    const q = p.matrixTransform(m.inverse());
    const hit = CIRCLES.reduce((t, c) => (Math.hypot(q.x - c.cx, q.y - c.cy) <= CR ? t | c.key : t), 0);
    if (hit) setMask(hit);
  };
  const r = IKIGAI[mask] ?? { name: 'Uncommon mix', text: 'These circles barely overlap on the diagram; think about what links them in your case.' };
  const inc = CIRCLES.filter(c => mask & c.key), exc = CIRCLES.filter(c => !(mask & c.key));
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 340" label={`Ikigai diagram. Selected: ${r.name}.`} onClick={onClick}>
          <defs>
            {CIRCLES.map(c => <clipPath key={c.key} id={`ik-${c.key}`}><circle cx={c.cx} cy={c.cy} r={CR} /></clipPath>)}
            <mask id="ik-ex">
              <rect width={340} height={340} fill="#fff" />
              {exc.map(c => <circle key={c.key} cx={c.cx} cy={c.cy} r={CR} fill="#000" />)}
            </mask>
          </defs>
          {CIRCLES.map(c => <circle key={c.key} cx={c.cx} cy={c.cy} r={CR} fill={c.color} fillOpacity={0.18} stroke={c.color} strokeWidth={1.5} style={{ cursor: 'pointer' }} />)}
          {mask > 0 && (
            <g mask="url(#ik-ex)" pointerEvents="none">
              {inc.reduceRight<React.ReactNode>((child, c) => <g clipPath={`url(#ik-${c.key})`}>{child}</g>, <rect width={340} height={340} fill={TEXT} fillOpacity={0.35} />)}
            </g>
          )}
          <T x={170} y={34} size={10.5} weight={700}>What you love</T>
          <T x={38} y={170} size={10.5} weight={700} rotate={-90}>What you’re good at</T>
          <T x={302} y={170} size={10.5} weight={700} rotate={90}>What the world needs</T>
          <T x={170} y={308} size={10.5} weight={700}>What you can be paid for</T>
          <T x={128} y={128} size={10}>Passion</T>
          <T x={212} y={128} size={10}>Mission</T>
          <T x={212} y={212} size={10}>Vocation</T>
          <T x={128} y={212} size={10}>Profession</T>
          <T x={170} y={170} size={12} weight={700}>Ikigai</T>
        </Svg>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="text-sm font-medium mb-1">Think of one activity or job. Is it something…</legend>
          {CIRCLES.map(c => (
            <label key={c.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!(mask & c.key)} onChange={() => setMask(m => m ^ c.key)} className="w-4 h-4 accent-current" />
              <span aria-hidden="true" className="w-2.5 h-2.5 rounded-[2px]" style={{ background: c.color }} />
              {c.name.replace('What ', '')}
            </label>
          ))}
        </fieldset>
        <Reading title={r.name}><p>{r.text}</p></Reading>
        <Hint>The shaded area shows exactly where your answers put you.</Hint>
      </Stage>
      <About
        how={['List a few activities and tick the circles for each; look for the ones closest to the centre.', 'Missing a circle is a clue: skill can be learned, pay can sometimes be found, need can be looked for.', 'Very few people sit in the centre for life. Most move toward it a step at a time.']}
        source="This four-circle Venn was published by Marc Winn (2014), adapting Andrés Zuzunaga’s purpose diagram and adding the Japanese word ikigai."
        caveat="A helpful career-reflection tool. In Japan, ikigai simply means a reason for living and often comes from small daily joys, not from pay or career." />
    </>
  );
}

// ═════════════════════════ Comfort, learning, panic zones ═════════════════════════

const ZONES = [
  { id: 'comfort', name: 'Comfort zone', r: 58, text: 'Familiar, safe and easy. Good for rest and recovery, but little growth if you never leave.', tip: 'Pick one small thing that’s slightly new this week.', color: PAL[2] },
  { id: 'learning', name: 'Learning zone', r: 105, text: 'New and a bit uncomfortable, but manageable. This is where skills grow.', tip: 'Stay here: stretch, practise, ask questions, accept some mistakes.', color: PAL[3] },
  { id: 'panic', name: 'Panic zone', r: 148, text: 'Too much, too fast. Stress takes over and learning stops.', tip: 'Step back: break it into smaller steps, get support, or slow the pace.', color: PAL[7] },
] as const;

export function Zones() {
  const [stretch, setStretch] = useState(50);
  const z = ZONES[stretch < 33 ? 0 : stretch < 75 ? 1 : 2];
  const C = 160;
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 320" label={`Comfort, learning and panic zones. You are in the ${z.name}.`}>
          {[...ZONES].reverse().map(zz => (
            <g key={zz.id} {...pressable(zz.name, () => setStretch(zz.id === 'comfort' ? 15 : zz.id === 'learning' ? 55 : 90), zz.id === z.id)}>
              <circle cx={C} cy={C} r={zz.r} fill={zz.color} fillOpacity={zz.id === z.id ? 0.5 : 0.18} stroke="rgba(var(--main_background))" strokeWidth={2.5} />
            </g>
          ))}
          <T x={C} y={C} size={12} weight={700}>Comfort</T>
          <T x={C} y={C - 82} size={12} weight={700}>Learning</T>
          <T x={C} y={C - 127} size={12} weight={700}>Panic</T>
        </Svg>
        <Range label="How stretched do you feel by what you’re doing?" value={stretch} onChange={setStretch} low="Not at all" high="Completely overwhelmed" />
        <Reading title={z.name} color={z.color}>
          <p>{z.text}</p>
          <p><b>Try:</b> {z.tip}</p>
        </Reading>
      </Stage>
      <About
        how={['Growth happens at the edge of the comfort zone, not far beyond it.', 'The learning zone moves outward as you grow: what was scary last year becomes comfortable.', 'If you keep ending up in panic, the steps are too big, not you too weak.']}
        source="Tom Senninger’s Learning Zone Model (2000), drawing on Lev Vygotsky’s zone of proximal development and the Yerkes–Dodson law."
        caveat="A simple teaching model rather than a measured one, but consistent with research on stress and learning." />
    </>
  );
}

// ═════════════════════════ Circles of control ═════════════════════════

const RINGS = [
  { id: 'control', name: 'Control', r: 52, text: 'What you do, say, choose and how you respond.', tip: 'Spend most of your energy here.', color: PAL[2] },
  { id: 'influence', name: 'Influence', r: 98, text: 'Things you can affect but not decide: other people, your team, your health, outcomes.', tip: 'Act through what you control: ask, suggest, set an example.', color: PAL[0] },
  { id: 'concern', name: 'Concern', r: 145, text: 'Things you care about but can’t change: the economy, the weather, the past, other people’s choices.', tip: 'Notice the worry, then let it go or move it inward: what part of this can I influence?', color: PAL[6] },
] as const;
type RingId = typeof RINGS[number]['id'];

export function Circles() {
  const [sel, setSel] = useState<RingId>('control');
  const [text, setText] = useState('');
  const [items, setItems] = useState<{ t: string; ring: RingId }[]>([]);
  const r = RINGS.find(x => x.id === sel)!;
  const C = 160;
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 320 320" label="Circles of control, influence and concern">
          {[...RINGS].reverse().map(rr => (
            <g key={rr.id} {...pressable(rr.name, () => setSel(rr.id), rr.id === sel)}>
              <circle cx={C} cy={C} r={rr.r} fill={rr.color} fillOpacity={rr.id === sel ? 0.45 : 0.15} stroke={LINE} strokeWidth={1} />
            </g>
          ))}
          <T x={C} y={C} size={12} weight={700}>Control</T>
          <T x={C} y={C - 76} size={12} weight={700}>Influence</T>
          <T x={C} y={C - 122} size={12} weight={700}>Concern</T>
        </Svg>
        <Pick label="Circle" value={sel} onChange={setSel} options={RINGS.map(x => ({ id: x.id, label: x.name }))} />
        <Reading title={`Circle of ${r.name.toLowerCase()}`} color={r.color}>
          <p>{r.text}</p>
          <p><b>Try:</b> {r.tip}</p>
        </Reading>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (text.trim()) { setItems(xs => [...xs, { t: text.trim(), ring: sel }]); setText(''); } }}>
          <input value={text} onChange={e => setText(e.target.value)} maxLength={80} aria-label={`Add a worry to the ${r.name} circle`}
            placeholder={`Add something to “${r.name}”`} className="w-full p-2 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active" />
          <button type="submit" className={btn} disabled={!text.trim()}>Add</button>
        </form>
        {items.length > 0 && (
          <div className="grid sm:grid-cols-3 gap-2 text-sm">
            {RINGS.map(rr => (
              <div key={rr.id} className="p-2 rounded-md border border-border_color bg-main_background">
                <p className="text-xs font-semibold mb-1 flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ background: rr.color }} />{rr.name}</p>
                <ul className="flex flex-col gap-0.5">{items.filter(x => x.ring === rr.id).map((x, i) => <li key={i}>{x.t}</li>)}</ul>
              </div>
            ))}
          </div>
        )}
        <Hint>Nothing you add here is saved.</Hint>
      </Stage>
      <About
        how={['Write down everything on your mind and place each item in a circle.', 'Proactive people grow their circle of influence by acting on what they control; worrying about the outer circle tends to shrink it.', 'Same idea as the Stoic “dichotomy of control”.']}
        source="Stephen Covey, The 7 Habits of Highly Effective People (1989), which described the circles of concern and influence. Many later versions add the inner circle of control."
        caveat="A practical thinking tool, not a scientific model." />
    </>
  );
}

