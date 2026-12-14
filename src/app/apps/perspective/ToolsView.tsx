import { useState } from "react";
import { EMPATHY, FOUNDATIONS, HATS, LADDER, POSITIONS, TURING_STEPS } from "@/utils/perspectiveData";
import { About, BG, Hint, LINE, PAL, Pick, Reading, Stage, Svg, T, TEXT, btn, field, pressable } from "./ui";

type Tool = 'ladder' | 'positions' | 'steelman' | 'hats' | 'empathy' | 'turing';

export default function ToolsView() {
  const [tool, setTool] = useState<Tool>('ladder');
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">Practical ways to step into someone else’s view, especially when you disagree. Nothing you type is saved.</p>
      <Pick label="Tool" value={tool} onChange={setTool} options={[
        { id: 'ladder', label: 'Ladder of inference' },
        { id: 'positions', label: 'Four positions' },
        { id: 'steelman', label: 'Steelman' },
        { id: 'hats', label: 'Six thinking hats' },
        { id: 'empathy', label: 'Empathy map' },
        { id: 'turing', label: 'Ideological Turing test' },
      ]} />
      {tool === 'ladder' ? <Ladder /> : tool === 'positions' ? <Positions /> : tool === 'steelman' ? <Steelman />
        : tool === 'hats' ? <Hats /> : tool === 'empathy' ? <Empathy /> : <Turing />}
    </div>
  );
}

// ───────────── Ladder of inference ─────────────

function Ladder() {
  const [i, setI] = useState(3);
  const r = LADDER[i];
  const y = (k: number) => 282 - k * 40;
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 300" label={`Ladder of inference, seven rungs. Selected: ${r.name}.`} max="26rem">
          <line x1={40} x2={40} y1={12} y2={296} stroke={TEXT} strokeWidth={3} strokeLinecap="round" />
          <line x1={96} x2={96} y1={12} y2={296} stroke={TEXT} strokeWidth={3} strokeLinecap="round" />
          {LADDER.map((l, k) => {
            const on = k === i;
            return (
              <g key={l.name} {...pressable(`${k + 1}. ${l.name}`, () => setI(k), on)}>
                <rect x={30} y={y(k) - 16} width={300} height={32} fill="transparent" />
                <line x1={40} x2={96} y1={y(k)} y2={y(k)} stroke={on ? PAL[0] : TEXT} strokeWidth={on ? 6 : 3} strokeLinecap="round" />
                <T x={112} y={y(k)} size={11} anchor="start" weight={on ? 700 : 500}>{k + 1}. {l.name}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${i + 1}. ${r.name}`} color={PAL[0]}>
          <p>{r.what}</p>
          <p><b>Example:</b> “{r.example}”</p>
          <p><b>Climb back down:</b> {r.down}</p>
        </Reading>
        <Hint>We climb from the bottom to the top in seconds, without noticing. Our beliefs then decide what we notice next time: a loop.</Hint>
      </Stage>
      <About
        how={['When you feel sure about someone’s motives, ask which rung you are on.', 'Walk down out loud: “Here’s what I saw… here’s what I took it to mean… is that right?”', 'Ask others to share their rungs too: “What led you to that?”']}
        source="Chris Argyris (1970s–1990), popularised by Peter Senge and colleagues in The Fifth Discipline Fieldbook (1994)."
        caveat="A thinking tool, not a scientific model, but it fits research on how quickly we jump to conclusions." />
    </>
  );
}

// ───────────── Four positions ─────────────

function Positions() {
  const [i, setI] = useState(1);
  const p = POSITIONS[i];
  const spots: [number, number, string][] = [[100, 150, 'Me'], [240, 150, 'Them'], [170, 66, 'Observer']];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 230" label={`Four positions. Selected: ${p.name}.`} max="26rem">
          <g {...pressable(POSITIONS[3].name, () => setI(3), i === 3)}>
            <ellipse cx={170} cy={120} rx={160} ry={105} fill={PAL[2]} fillOpacity={i === 3 ? 0.25 : 0.08} stroke={TEXT} strokeOpacity={i === 3 ? 0.9 : 0.4} strokeDasharray="5 4" strokeWidth={i === 3 ? 2 : 1.2} />
            <T x={170} y={212} size={10} weight={i === 3 ? 700 : 500}>4. The whole system</T>
          </g>
          <line x1={133} x2={207} y1={150} y2={150} stroke={TEXT} strokeOpacity={0.4} strokeWidth={1.5} />
          {spots.map(([x, yy, label], k) => (
            <g key={label} {...pressable(POSITIONS[k].name, () => setI(k), i === k)}>
              <circle cx={x} cy={yy} r={33} fill={k === 2 ? BG : PAL[k]} fillOpacity={k === 2 ? 1 : i === k ? 0.7 : 0.25} stroke={i === k ? TEXT : LINE} strokeWidth={i === k ? 2.5 : 1.2} />
              <T x={x} y={yy} size={9.5} weight={i === k ? 700 : 500}>{k + 1}. {label}</T>
            </g>
          ))}
        </Svg>
        <Reading title={p.name} color={i === 3 ? PAL[2] : i === 2 ? undefined : PAL[i]}>
          <p>{p.how}</p>
          <ul className="list-disc pl-5">{p.ask.map(q => <li key={q}>{q}</li>)}</ul>
        </Reading>
        <Hint>Go through all four, in order, about one real disagreement. Physically moving between chairs helps more than you would expect.</Hint>
      </Stage>
      <About
        how={['Take five minutes before a difficult talk.', 'Speaking as “I” in the second position is the key: it makes you feel their side, not just think about it.', 'Come back to the first position at the end and notice what has changed.']}
        source="“Perceptual positions”, described by John Grinder and Judith DeLozier (1987) and widely used in coaching and mediation. It overlaps with the empty-chair work of Gestalt therapy."
        caveat="The positions come from NLP, which has little scientific support overall; perspective-taking itself is well studied and reduces conflict." />
    </>
  );
}

// ───────────── Steelman ─────────────

function Steelman() {
  const [view, setView] = useState('');
  const [reason, setReason] = useState('');
  const [value, setValue] = useState<string>('');
  const [agree, setAgree] = useState('');
  const [learned, setLearned] = useState('');
  const [copied, setCopied] = useState(false);
  // Blanks show as [hints] so the sentence never ends up with stray punctuation.
  const v = (s: string, hint: string) => s.trim().replace(/[.!]+$/, '') || `[${hint}]`;
  const text = `Let me check I understand. You think ${v(view, 'their view')}, mainly because ${v(reason, 'their reason')}${value ? `, and what matters most to you here is ${value}` : ''}. ` +
    `I agree that ${v(agree, 'what is true in it')}. I hadn’t really thought about ${v(learned, 'what you learned')}. Where I see it a bit differently is…`;
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };

  return (
    <>
      <Stage>
        <p className="text-sm">Build the strongest version of their view before you disagree with it.</p>
        <label className="flex flex-col gap-1 text-sm"><span className="font-medium">1. What do they believe?</span>
          <input className={field} value={view} onChange={e => setView(e.target.value)} placeholder="the new road should go through the market" /></label>
        <label className="flex flex-col gap-1 text-sm"><span className="font-medium">2. Their best reason (as they would put it)</span>
          <input className={field} value={reason} onChange={e => setReason(e.target.value)} placeholder="it would bring more customers to the shops" /></label>
        <div className="flex flex-col gap-1 text-sm"><span className="font-medium">3. The value behind it (optional)</span>
          <Pick label="Value behind it" value={value} onChange={setValue} options={[{ id: '', label: 'Not sure' }, ...FOUNDATIONS.map(f => ({ id: f.about.replace(/\.$/, '').toLowerCase(), label: f.name }))]} /></div>
        <label className="flex flex-col gap-1 text-sm"><span className="font-medium">4. What is true or fair in it?</span>
          <input className={field} value={agree} onChange={e => setAgree(e.target.value)} placeholder="the shopkeepers have had a hard few years" /></label>
        <label className="flex flex-col gap-1 text-sm"><span className="font-medium">5. What did you learn from it?</span>
          <input className={field} value={learned} onChange={e => setLearned(e.target.value)} placeholder="how much the shops depend on passing traffic" /></label>
        <Reading title="Say this first" color={PAL[0]}>
          <p className="text-base">“{text}”</p>
          <button type="button" className={`${btn} self-start`} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
        </Reading>
        <Hint>If they would say “yes, exactly” to steps 1 to 3, you have earned the right to disagree.</Hint>
      </Stage>
      <About
        how={['Rapoport’s rules: restate their view so well they wish they’d put it that way; list where you agree; say what you learned; only then criticise.', 'Write it before a difficult conversation, or send it as a message to start one.']}
        source="Anatol Rapoport’s rules for criticism, popularised by philosopher Daniel Dennett in Intuition Pumps (2013). A “steelman” is the opposite of a straw man."
        caveat="A communication practice. It works best when you mean it." />
    </>
  );
}

// ───────────── Six thinking hats ─────────────

function Hats() {
  const [i, setI] = useState(0);
  const h = HATS[i];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 90" label={`Six thinking hats. Selected: ${h.name}.`} max="30rem">
          {HATS.map((x, k) => {
            const cx = 30 + k * 56, on = k === i;
            return (
              <g key={x.name} {...pressable(`${x.name} hat: ${x.think}`, () => setI(k), on)}>
                <circle cx={cx} cy={36} r={on ? 24 : 20} fill={x.color} fillOpacity={on ? 0.9 : 0.45} stroke={on ? TEXT : LINE} strokeWidth={on ? 2.5 : 1} />
                <T x={cx} y={78} size={10} weight={on ? 700 : 500}>{x.name}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${h.name} hat: ${h.think}`}>
          <p>{h.ask}</p>
        </Reading>
        <p className="text-sm"><b>A sequence for a disagreement:</b> Blue (agree the goal) → White (facts) → Red (feelings, no justifying) → Yellow (benefits of each side) → Black (risks of each side) → Green (new options) → Blue (decide).</p>
      </Stage>
      <About
        how={['Everyone wears the same hat at the same time, so people stop arguing past each other.', 'It lets cautious people be positive and enthusiasts look at risks, without losing face.']}
        source="Edward de Bono, Six Thinking Hats (1985)."
        caveat="Popular in teams and schools; there is little formal research, but it is a simple, low-risk structure." />
    </>
  );
}

// ───────────── Empathy map ─────────────

function Empathy() {
  const [i, setI] = useState(1);
  const q = EMPATHY[i];
  const boxes: [number, number][] = [[20, 10], [172, 10], [20, 132], [172, 132]];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 254" label={`Empathy map. Selected: ${q.name}.`} max="26rem">
          {EMPATHY.map((e, k) => {
            const [x, y] = boxes[k], on = k === i;
            return (
              <g key={e.name} {...pressable(e.name, () => setI(k), on)}>
                <rect x={x} y={y} width={148} height={114} rx={8} fill={PAL[k]} fillOpacity={on ? 0.45 : 0.12} stroke={on ? TEXT : 'none'} strokeWidth={2} />
                <T x={x + (k % 2 ? 128 : 20)} y={y + (k < 2 ? 18 : 96)} size={12} weight={700} anchor={k % 2 ? 'end' : 'start'}>{e.name}</T>
              </g>
            );
          })}
          <circle cx={170} cy={127} r={26} fill={BG} stroke={TEXT} strokeOpacity={0.6} strokeWidth={1.5} />
          <T x={170} y={127} size={10} weight={600}>Them</T>
        </Svg>
        <Reading title={q.name} color={PAL[i]}>
          <ul className="list-disc pl-5">{q.ask.map(a => <li key={a}>{a}</li>)}</ul>
        </Reading>
        <p className="text-sm"><b>Then add:</b> their <b>pains</b> (fears, frustrations, obstacles) and their <b>gains</b> (what they hope for, what success means to them).</p>
        <Hint>Fill it in on paper. The gap between what they say and what they do is often the most useful thing on the page.</Hint>
      </Stage>
      <About
        how={['Use it for a family member, a customer, or someone on the other side of an argument.', 'Mark what you know from what they said or did, separately from what you are guessing.']}
        source="Dave Gray at XPLANE (around 2010), now standard in design thinking and user research."
        caveat="A structured guessing tool. Check your guesses with the real person." />
    </>
  );
}

// ───────────── Ideological Turing test ─────────────

function Turing() {
  const [done, setDone] = useState<boolean[]>(TURING_STEPS.map(() => false));
  const n = done.filter(Boolean).length;
  return (
    <>
      <Stage>
        <p className="text-sm">Can you explain the other side so well that its supporters couldn’t tell you aren’t one of them?</p>
        <ol className="flex flex-col gap-2">
          {TURING_STEPS.map((s, k) => (
            <li key={s}>
              <label className="flex gap-2 items-start text-sm cursor-pointer">
                <input type="checkbox" className="mt-1 accent-current" checked={done[k]} onChange={() => setDone(d => d.map((x, j) => j === k ? !x : x))} />
                <span><b>{k + 1}.</b> {s}</span>
              </label>
            </li>
          ))}
        </ol>
        <Reading title={`${n} of ${TURING_STEPS.length} steps done`} color={PAL[2]}>
          <p>{n === TURING_STEPS.length ? 'If a supporter would sign your summary, you understand the view, whether or not you agree with it.' : 'Most people find this much harder than expected. That gap is the useful part.'}</p>
        </Reading>
      </Stage>
      <About
        how={['Try it on the political issue you feel most strongly about.', 'Do it in pairs: each writes the other’s view, then they swap and mark each other.']}
        source="Proposed by economist Bryan Caplan (2011), after Alan Turing’s test for machine intelligence."
        caveat="A self-check exercise, not a measurement." />
    </>
  );
}
