import { useState } from "react";
import { MASLOW, PUZZLES, QUADRANTS, SA_TRAITS, THINKING } from "@/utils/perspectiveData";
import { About, Bar, Hint, PAL, Pick, Reading, Stage, Svg, T, TEXT, btn, field, pressable } from "./ui";

type Part = 'thinking' | 'needs' | 'quadrants' | 'map';
type QId = typeof QUADRANTS[number]['id'];

/** Everything the Me tab knows, kept here so “Your map” can sum it up. Nothing is saved. */
type MeState = {
  puzzles: (number | null)[];
  needs: number[]; needsTouched: boolean; traits: boolean[];
  situation: string; notes: Record<QId, string>; start: QId | null;
};

const initial: MeState = {
  puzzles: PUZZLES.map(() => null),
  needs: MASLOW.map(() => 5), needsTouched: false, traits: SA_TRAITS.map(() => false),
  situation: '', notes: { I: '', It: '', We: '', Its: '' }, start: null,
};

/** The quadrant diagonally opposite is the one people most often overlook. */
const OPPOSITE: Record<QId, QId> = { I: 'Its', Its: 'I', It: 'We', We: 'It' };

export default function MeView() {
  const [part, setPart] = useState<Part>('thinking');
  const [me, setMe] = useState<MeState>(initial);
  const update = (patch: Partial<MeState>) => setMe(m => ({ ...m, ...patch }));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">
        Start with yourself. How do you think, what is driving your attention right now, and which parts of reality do you tend to notice or miss?
        Nothing you enter here is saved.
      </p>
      <Pick label="Part" value={part} onChange={setPart} options={[
        { id: 'thinking', label: 'How I think' },
        { id: 'needs', label: 'What drives me now' },
        { id: 'quadrants', label: 'Four views of a situation' },
        { id: 'map', label: 'My map' },
      ]} />
      {part === 'thinking' ? <Thinking me={me} update={update} />
        : part === 'needs' ? <Needs me={me} update={update} />
          : part === 'quadrants' ? <Quadrants me={me} update={update} />
            : <MyMap me={me} go={setPart} />}
    </div>
  );
}

type Props = { me: MeState; update: (p: Partial<MeState>) => void };

// ───────────── Thinking (Piaget and post-formal) ─────────────

function thinkingStyle(answers: (number | null)[]) {
  const given = answers.filter((a): a is number => a !== null);
  if (given.length < 3) return null;
  const fives = given.filter(a => a === 5).length, fours = given.filter(a => a === 4).length;
  if (fives >= 3) return THINKING[4];
  if (fours + fives >= given.length * 0.6) return THINKING[3];
  return THINKING[2];
}

function Thinking({ me, update }: Props) {
  const [n, setN] = useState(4);
  const st = THINKING[n - 1];
  const style = thinkingStyle(me.puzzles);
  const count = (s: number) => me.puzzles.filter(a => a === s).length;

  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 236" label={`Stages of thinking from Piaget to post-formal. Selected: ${st.name}.`} max="28rem">
          {THINKING.map((t, i) => {
            const h = 96 + i * 32, x = 12 + i * 64, on = t.n === n;
            return (
              <g key={t.n} {...pressable(`${t.name}, ${t.age}`, () => setN(t.n), on)}>
                <rect x={x} y={228 - h} width={60} height={h} rx={4} fill={PAL[2]} fillOpacity={on ? 0.7 : 0.15 + i * 0.07} stroke={on ? TEXT : 'none'} strokeWidth={2} />
                <T x={x + 30} y={228 - h + 16} size={14} weight={700}>{t.n}</T>
                <T x={x + 30} y={222} size={9.5} anchor="start" weight={on ? 700 : 500} rotate={-90}>{t.name}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${st.n}. ${st.name}`} color={PAL[2]}>
          <p className="text-xs opacity-75">{st.age}</p>
          <p><b>Can:</b> {st.can}</p>
          <p><b>Can’t yet:</b> {st.cant}</p>
          <p><b>Classic test:</b> {st.test}</p>
          <p><b>In adults:</b> {st.adult}</p>
        </Reading>
        <Hint>Each stage builds on the ones before. Adults move up and down between them depending on the topic, tiredness and stress.</Hint>
      </Stage>

      <Stage>
        <h3 className="font-semibold">How do you approach problems?</h3>
        <p className="text-sm opacity-80">Six quick puzzles. Pick your honest first reaction, not the answer that sounds best.</p>
        {PUZZLES.map((p, qi) => (
          <div key={p.q} className="flex flex-col gap-1.5 text-sm" role="group" aria-label={p.q}>
            <p className="font-medium">{qi + 1}. {p.q}</p>
            <div className="flex flex-col gap-1.5">
              {p.options.map(([s, text]) => (
                <button key={text} type="button" aria-pressed={me.puzzles[qi] === s} onClick={() => update({ puzzles: me.puzzles.map((x, j) => j === qi ? s : x) })}
                  className={`p-2 rounded-md border text-left ${me.puzzles[qi] === s ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
                  {text}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-col gap-1">
          {[5, 4, 3].map(s => <Bar key={s} label={THINKING[s - 1].name} value={count(s)} max={PUZZLES.length} color={PAL[2]} note={String(count(s))} bold={style?.n === s} />)}
        </div>
        {style ? (
          <Reading title={`You tend to reach for ${style.name.toLowerCase()} thinking`} color={PAL[2]}>
            <p>{style.adult}</p>
            {style.n === 3 && <p><b>To stretch:</b> before acting, ask “what if…?” and test one change at a time.</p>}
            {style.n === 4 && <p><b>To stretch:</b> in disagreements, ask what the other person’s framework gets right before weighing pros and cons.</p>}
            {style.n === 5 && <p><b>Watch out for:</b> seeing so many sides that you never decide. Sometimes a clear, simple answer is the wise one.</p>}
            <p className="text-xs opacity-75">This reflects how you approached these puzzles, not intelligence. Everyone uses all three; the question is which one you reach for first.</p>
          </Reading>
        ) : <Hint>Answer at least three puzzles to see your pattern.</Hint>}
      </Stage>
      <About
        how={['Notice which stage you drop to when upset: taking things personally and all-or-nothing thinking are signs of the earlier stages.', 'With children, match explanations to their stage: concrete examples before abstract rules.', 'Post-formal thinking grows through real dilemmas with no clean answer, and through people who see things differently.']}
        source="Jean Piaget’s stages of cognitive development (1920s–1970s). “Post-formal” thinking was proposed by later researchers, including Klaus Riegel (dialectical thinking, 1973), Patricia Arlin (problem finding, 1975), Jan Sinnott and Michael Commons. The puzzles are written for this app."
        caveat="Piaget’s stages are foundational, though later research found children can do some things earlier than he thought. Post-formal thinking is less firmly established. The puzzles are reflection prompts, not a test." />
    </>
  );
}

// ───────────── Needs (Maslow) ─────────────

function needsDriver(needs: number[]) {
  const i = needs.findIndex(v => v < 6);
  return i === -1 ? null : MASLOW[i];
}

function Needs({ me, update }: Props) {
  const driver = needsDriver(me.needs);
  const setNeed = (i: number, v: number) => update({ needs: me.needs.map((x, j) => j === i ? v : x), needsTouched: true });
  const traits = me.traits.filter(Boolean).length;
  // Pyramid geometry: tier 0 is the base.
  const base = 300, topW = 60, H = 36, top = 8, cx = 170, N = MASLOW.length;
  const widthAt = (y: number) => topW + ((y - top) / (N * H)) * (base - topW);

  return (
    <>
      <Stage>
        <p className="text-sm">How well met is each need for you <b>right now</b>? Move each slider.</p>
        <Svg viewBox={`0 0 340 ${top + N * H + 8}`} label={`Needs pyramid. ${MASLOW.map((m, i) => `${m.name} ${me.needs[i]} of 10`).join(', ')}.`} max="28rem">
          <defs>
            {MASLOW.map((_, i) => {
              const y0 = top + (N - 1 - i) * H, y1 = y0 + H - 3;
              const w0 = widthAt(y0), w1 = widthAt(y1);
              return <clipPath key={i} id={`tier-${i}`}><path d={`M${cx - w0 / 2},${y0}H${cx + w0 / 2}L${cx + w1 / 2},${y1}H${cx - w1 / 2}Z`} /></clipPath>;
            })}
          </defs>
          {MASLOW.map((m, i) => {
            const y0 = top + (N - 1 - i) * H, w1 = widthAt(y0 + H - 3), color = m.kind === 'growth' ? PAL[2] : PAL[0], on = driver?.id === m.id;
            return (
              <g key={m.id} clipPath={`url(#tier-${i})`}>
                <rect x={0} y={y0} width={340} height={H} fill={color} fillOpacity={0.12} />
                <rect x={cx - w1 / 2} y={y0} width={(w1 * me.needs[i]) / 10} height={H} fill={color} fillOpacity={on ? 0.8 : 0.5} />
              </g>
            );
          })}
          {MASLOW.map((m, i) => {
            const y0 = top + (N - 1 - i) * H, on = driver?.id === m.id;
            return <T key={m.id} x={cx} y={y0 + (H - 3) / 2} size={i === N - 1 ? 8.5 : 10} weight={on ? 700 : 600}>{i === N - 1 ? 'Beyond self' : m.name}</T>;
          })}
          <line x1={cx - 150} x2={cx + 150} y1={top + 2 * H - 1.5} y2={top + 2 * H - 1.5} stroke={TEXT} strokeOpacity={0.5} strokeDasharray="4 3" />
          <T x={334} y={top + 2 * H - 10} size={8.5} anchor="end" opacity={0.7}>growth ↑</T>
          <T x={334} y={top + 2 * H + 8} size={8.5} anchor="end" opacity={0.7}>deficiency ↓</T>
        </Svg>
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
          {MASLOW.map((m, i) => (
            <label key={m.id} className="flex flex-col gap-0.5 text-sm">
              <span className="flex justify-between"><span className="font-medium">{m.name}</span><span className="tabular-nums opacity-75">{me.needs[i]}/10</span></span>
              <input type="range" min={0} max={10} value={me.needs[i]} onChange={e => setNeed(i, Number(e.target.value))} className="accent-current" aria-label={`${m.name}: how well met`} />
              <span className="text-xs opacity-60">{m.covers}</span>
            </label>
          ))}
        </div>
        {!me.needsTouched ? <Hint>The fill shows how met each need is. Move the sliders to match your life now.</Hint>
          : driver ? (
            <Reading title={`Driving your thinking now: ${driver.name.toLowerCase()}`} color={driver.kind === 'growth' ? PAL[2] : PAL[0]}>
              <p>{driver.unmet}</p>
              {driver.kind === 'deficiency' && <p>Maslow called this <b>deficiency thinking</b>: a missing need narrows attention to itself. Research on scarcity finds the same: worry about money or time uses up mental “bandwidth”, so everyone thinks less clearly under it.</p>}
              <p><b>Try:</b> one small step for this need this week, before working on bigger goals.</p>
            </Reading>
          ) : (
            <Reading title="Growth mode" color={PAL[2]}>
              <p>Your needs feel largely met. Maslow described this as <b>being-cognition</b>: you can see people and things more for what they are, rather than for what they can give you.</p>
              <p><b>Try:</b> turn some attention outward: something beyond yourself that you could serve.</p>
            </Reading>
          )}
      </Stage>
      <Stage>
        <h3 className="font-semibold">Traits Maslow found in self-actualising people</h3>
        <p className="text-sm opacity-80">Tick those that are true of you most of the time. Nobody has all of them, including the people he studied.</p>
        <div className="flex flex-col gap-1.5">
          {SA_TRAITS.map((t, i) => (
            <label key={t} className="flex gap-2 items-start text-sm cursor-pointer">
              <input type="checkbox" className="mt-1 accent-current" checked={me.traits[i]} onChange={() => update({ traits: me.traits.map((x, j) => j === i ? !x : x) })} />
              <span>{t}</span>
            </label>
          ))}
        </div>
        <Reading title={`${traits} of ${SA_TRAITS.length}`} color={PAL[2]}>
          <p>{traits === 0 ? 'Tick any that fit.' : traits < 6 ? 'A start. Pick one unticked trait and notice one moment this week when you could practise it.' : traits < 11 ? 'Many of these are part of how you live. Which unticked one would make the biggest difference?' : 'A strong match. Maslow also noted these people had real flaws: stubbornness, absent-mindedness, sometimes coldness.'}</p>
        </Reading>
      </Stage>
      <About
        how={['When thinking feels stuck or reactive, check the base of the pyramid first: sleep, food, safety and money worries.', 'Needs overlap: you don’t finish one level before working on the next.', 'Late in life Maslow added self-transcendence: the fullest growth comes from serving something beyond yourself.']}
        source="Abraham Maslow, “A Theory of Human Motivation” (1943), Motivation and Personality (1954), Toward a Psychology of Being (1962) for deficiency and being-cognition, and his 1969 writing on self-transcendence. Scarcity research: Sendhil Mullainathan and Eldar Shafir (2013)."
        caveat="Research supports the needs themselves but not a strict order. Maslow’s self-actualisation study was based on a small, hand-picked group." />
    </>
  );
}

// ───────────── Four quadrants (Wilber) ─────────────

function Quadrants({ me, update }: Props) {
  const [sel, setSel] = useState<QId>('I');
  const q = QUADRANTS.find(x => x.id === sel)!;
  const filled = QUADRANTS.filter(x => me.notes[x.id].trim());
  const empty = QUADRANTS.filter(x => !me.notes[x.id].trim());
  const pos: Record<QId, [number, number]> = { I: [40, 24], It: [180, 24], We: [40, 144], Its: [180, 144] };
  const color: Record<QId, string> = { I: PAL[4], It: PAL[0], We: PAL[2], Its: PAL[3] };

  return (
    <>
      <Stage>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">A situation in your life</span>
          <input className={field} value={me.situation} onChange={e => update({ situation: e.target.value })} placeholder="I keep putting off studying" />
        </label>
        <Svg viewBox="0 0 340 290" label={`Four quadrants. Selected: ${q.name}. Notes in ${filled.length} of 4.`} max="28rem">
          <T x={110} y={12} size={9.5} weight={600} opacity={0.75}>Inside (felt, meant)</T>
          <T x={250} y={12} size={9.5} weight={600} opacity={0.75}>Outside (seen, measured)</T>
          <T x={16} y={84} size={9.5} weight={600} opacity={0.75} rotate={-90}>Individual</T>
          <T x={16} y={204} size={9.5} weight={600} opacity={0.75} rotate={-90}>Collective</T>
          {QUADRANTS.map(x => {
            const [px, py] = pos[x.id], on = x.id === sel, has = !!me.notes[x.id].trim();
            return (
              <g key={x.id} {...pressable(x.name, () => setSel(x.id), on)}>
                <rect x={px} y={py} width={136} height={116} rx={8} fill={color[x.id]} fillOpacity={on ? 0.45 : 0.14} stroke={on ? TEXT : 'none'} strokeWidth={2} />
                <T x={px + 68} y={py + 44} size={22} weight={700}>{x.id}</T>
                <T x={px + 68} y={py + 72} size={10} weight={600}>{x.name.split(' · ')[1]}</T>
                <T x={px + 68} y={py + 96} size={9} opacity={0.75}>{has ? '✓ noted' : 'tap to explore'}</T>
              </g>
            );
          })}
          <T x={170} y={276} size={9} opacity={0.65}>Every situation has all four sides at once.</T>
        </Svg>
        <Reading title={q.name} color={color[q.id]}>
          <p>{q.looks}</p>
          <ul className="list-disc pl-5">{q.ask.map(a => <li key={a}>{a}</li>)}</ul>
          <p><b>Test of truth here:</b> {q.truth}</p>
          <label className="flex flex-col gap-1 pt-1">
            <span className="text-xs opacity-75">Your notes for this view{me.situation.trim() ? ` on “${me.situation.trim()}”` : ''}</span>
            <textarea className={`${field} min-h-[4.5rem]`} value={me.notes[q.id]} onChange={e => update({ notes: { ...me.notes, [q.id]: e.target.value } })} placeholder={`e.g. ${q.example}`} />
          </label>
        </Reading>
        {filled.length >= 2 && empty.length > 0 && (
          <Hint>Still unexplored: {empty.map(x => x.name).join(', ')}. The view you skip is often where the stuck part is.</Hint>
        )}
        {filled.length === 4 && (
          <Reading title="The whole picture" color={PAL[2]}>
            {QUADRANTS.map(x => <p key={x.id}><b>{x.id}:</b> {me.notes[x.id]}</p>)}
            <p><b>Try:</b> pick one small change in each view. Changes in all four together last much longer than in one.</p>
          </Reading>
        )}
      </Stage>
      <Stage>
        <h3 className="font-semibold">Which view do you usually start from?</h3>
        <Pick label="Usual starting view" value={me.start} onChange={v => update({ start: v })} options={QUADRANTS.map(x => ({ id: x.id, label: x.name }))} />
        {me.start ? (() => {
          const s = QUADRANTS.find(x => x.id === me.start)!, o = QUADRANTS.find(x => x.id === OPPOSITE[s.id])!;
          return (
            <Reading title={`You start from ${s.id}; your likely blind spot is ${o.id}`} color={color[o.id]}>
              <p>{s.who} Starting there is a strength.</p>
              <p>The view diagonally opposite, <b>{o.name}</b>, is the one people most often overlook. Next time, ask: “{o.ask[0]}”</p>
            </Reading>
          );
        })() : <Hint>Doctors often start with It, therapists with I, teachers with We, economists with Its. What about you?</Hint>}
      </Stage>
      <About
        how={['When you are stuck, go round all four: a problem that won’t shift often has a cause in a view you haven’t looked at.', 'Arguments often happen because each person is looking from a different quadrant and both are right.', 'Use it for health, relationships, work or social issues.']}
        source="Ken Wilber’s AQAL (“all quadrants, all levels”) model in Sex, Ecology, Spirituality (1995) and A Theory of Everything (2000). The four “tests of truth” follow his use of Jürgen Habermas’s validity claims."
        caveat="A widely used framework for integrating perspectives, not a scientific theory that makes testable predictions." />
    </>
  );
}

// ───────────── My map ─────────────

function MyMap({ me, go }: { me: MeState; go: (p: Part) => void }) {
  const style = thinkingStyle(me.puzzles);
  const driver = me.needsTouched ? needsDriver(me.needs) : undefined;
  const traits = me.traits.filter(Boolean).length;
  const start = me.start ? QUADRANTS.find(x => x.id === me.start)! : null;
  const blind = start ? QUADRANTS.find(x => x.id === OPPOSITE[start.id])! : null;
  const [copied, setCopied] = useState(false);

  const lines = [
    style && `Thinking: I tend to reach for ${style.name.toLowerCase()} thinking.`,
    driver !== undefined && (driver ? `Needs: ${driver.name.toLowerCase()} is the need driving my attention right now.` : 'Needs: my needs feel largely met; I am in growth mode.'),
    traits > 0 && `Growth: ${traits} of ${SA_TRAITS.length} of Maslow’s self-actualising traits fit me.`,
    start && blind && `Views: I usually start from “${start.name}”; my likely blind spot is “${blind.name}”.`,
  ].filter(Boolean) as string[];
  const copy = async () => { try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };

  const Row = ({ title, value, part, color }: { title: string; value: string | null; part: Part; color: string }) => (
    <div className="flex gap-3 items-start p-3 rounded-md border border-border_color bg-main_background">
      <span aria-hidden="true" className="w-3 h-3 mt-1 rounded-[2px] shrink-0" style={{ background: color }} />
      <div className="flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        <p className={value ? '' : 'opacity-60'}>{value ?? 'Not filled in yet.'}</p>
      </div>
      {!value && <button type="button" className={`${btn} shrink-0`} onClick={() => go(part)}>Go</button>}
    </div>
  );

  return (
    <>
      <Stage>
        <p className="text-sm opacity-80">A snapshot of today. It will change with your mood, your circumstances and as you grow.</p>
        <Row title="How I think" part="thinking" color={PAL[2]} value={style ? `${style.name}: ${style.adult}` : null} />
        <Row title="What drives me now" part="needs" color={PAL[0]}
          value={driver === undefined ? null : driver ? `${driver.name}. ${driver.unmet}` : 'Growth mode: my basic needs feel met.'} />
        <Row title="Self-actualising traits" part="needs" color={PAL[2]} value={traits ? `${traits} of ${SA_TRAITS.length}` : null} />
        <Row title="How I look at situations" part="quadrants" color={PAL[4]} value={start && blind ? `I start from ${start.name}. Blind spot: ${blind.name}.` : null} />
        {lines.length > 0 && (
          <Reading title="This week, try" color={PAL[2]}>
            {driver && <p>Look after <b>{driver.name.toLowerCase()}</b> first: one small step.</p>}
            {blind && <p>In one situation, ask the <b>{blind.id}</b> question: “{blind.ask[0]}”</p>}
            {style?.n === 3 && <p>Before acting, ask “what if…?” once a day.</p>}
            {style?.n === 4 && <p>In one disagreement, name what the other view gets right first.</p>}
            {style?.n === 5 && <p>Make one decision quickly and simply, on purpose.</p>}
            <button type="button" className={`${btn} self-start mt-1`} onClick={copy}>{copied ? 'Copied' : 'Copy my map'}</button>
          </Reading>
        )}
      </Stage>
    </>
  );
}
