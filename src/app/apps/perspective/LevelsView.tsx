import { useState } from "react";
import { ACTION_LOGICS, ALIGN, HAWKINS, KEGAN, KOHLBERG, SPIRAL, type SpiralId } from "@/utils/perspectiveData";
import { About, Bar, Hint, PAL, Pick, Reading, Stage, Svg, T, TEXT, card, pressable } from "./ui";

type Map = 'spiral' | 'kegan' | 'logics' | 'kohlberg' | 'hawkins' | 'align';

const MAPS: { id: Map; label: string }[] = [
  { id: 'spiral', label: 'Spiral Dynamics' },
  { id: 'kegan', label: 'Orders of mind' },
  { id: 'logics', label: 'Leadership levels' },
  { id: 'kohlberg', label: 'Moral reasoning' },
  { id: 'hawkins', label: 'Map of Consciousness' },
  { id: 'align', label: 'How they line up' },
];

export default function LevelsView() {
  const [map, setMap] = useState<Map>('spiral');
  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} !p-3 text-sm flex flex-col gap-1`}>
        <p className="font-semibold">Read this first</p>
        <p className="opacity-85">
          These maps describe how people’s way of making sense of the world tends to grow more complex. A later level is not a better person:
          each one includes the earlier ones, everyone uses different levels in different parts of life, and every level has gifts and blind spots.
          Use them to understand and reach people, never to rank or dismiss them.
        </p>
      </div>
      <Pick label="Map" value={map} onChange={setMap} options={MAPS} />
      {map === 'spiral' ? <SpiralMap />
        : map === 'kegan' ? <KeganMap />
          : map === 'logics' ? <LogicsMap />
            : map === 'kohlberg' ? <KohlbergMap />
              : map === 'hawkins' ? <HawkinsMap />
                : <AlignMap />}
    </div>
  );
}

// ───────────── Spiral Dynamics ─────────────

/**
 * Pill widths for the spiral: each level is STEP wider than the one below (the visual
 * hierarchy), and the narrowest is just wide enough that every label keeps PAD on both sides.
 * Label width is estimated generously (bold, ~5.5 units per character at 10.5px).
 */
const PILL_STEP = 6, PILL_PAD = 14;
const PILL_BASE = Math.max(...SPIRAL.map((s, i) => `${s.name} · ${s.theme}`.length * 5.5 + 2 * PILL_PAD - i * PILL_STEP));
const pillWidth = (i: number) => PILL_BASE + i * PILL_STEP;
/** Centres of the “me” and “we” columns, chosen so the widest pills still clear the edges. */
const ME_X = 128, WE_X = 210;

function SpiralMap() {
  const [sel, setSel] = useState<SpiralId>('orange');
  const lv = SPIRAL.find(s => s.id === sel)!;
  const H = 34, top = 30;
  return (
    <>
      <Stage>
        <Svg viewBox={`0 0 340 ${top + SPIRAL.length * H + 8}`} label={`Spiral Dynamics: eight levels from Beige to Turquoise. Selected: ${lv.name}, ${lv.theme}.`} max="30rem">
          <T x={70} y={12} size={9.5} weight={600} opacity={0.7}>“Me”: express the self</T>
          <T x={270} y={12} size={9.5} weight={600} opacity={0.7}>“We”: fit into a group</T>
          {/* The swing between “me” and “we” levels, drawn as a zigzag up the spiral. */}
          <polyline fill="none" stroke={TEXT} strokeOpacity={0.25} strokeWidth={1.5} strokeDasharray="3 3"
            points={SPIRAL.map((s, i) => `${s.focus === 'me' ? ME_X : WE_X},${top + (SPIRAL.length - 1 - i) * H + H / 2}`).join(' ')} />
          {SPIRAL.map((s, i) => {
            const y = top + (SPIRAL.length - 1 - i) * H, w = pillWidth(i), cx = s.focus === 'me' ? ME_X : WE_X, on = s.id === sel;
            return (
              <g key={s.id} {...pressable(`${s.name}: ${s.theme}`, () => setSel(s.id), on)}>
                {/* Opaque base so the zigzag line only shows in the gaps, never through the text. */}
                <rect x={cx - w / 2} y={y + 3} width={w} height={H - 6} rx={14} fill="rgba(var(--main_background))" />
                <rect x={cx - w / 2} y={y + 3} width={w} height={H - 6} rx={14} fill={s.color} fillOpacity={on ? 0.75 : 0.28} stroke={on ? TEXT : 'none'} strokeWidth={2} />
                <T x={cx} y={y + H / 2} size={10.5} weight={on ? 700 : 500}>{s.name} · {s.theme}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${lv.name}: ${lv.theme}`} color={lv.color}>
          <p>{lv.worldview}</p>
          <p><b>Values:</b> {lv.values}</p>
          <p><b>Often seen in:</b> {lv.seen}</p>
          <p><b>In a conflict:</b> {lv.conflict}</p>
          <p><b>To reach them:</b> {lv.talk}</p>
          <p><b>Blind spot:</b> {lv.shadow}</p>
          <p><b>What helps the next step:</b> {lv.next}</p>
        </Reading>
        <Hint>Tap a level. Each one appears when life gets too complex for the one below it, and the swing between “me” and “we” repeats.</Hint>
      </Stage>
      <About
        how={['Listen for the level someone is speaking from right now, then talk in its language: duty to Blue, results to Orange, fairness and feelings to Green.', 'Most conflicts between groups are clashes between levels, not just between opinions.', 'Notice your own level too, and what it makes hard for you to see.']}
        source="Psychologist Clare W. Graves’ research on adult values (1950s–1970s), later developed by Don Beck and Christopher Cowan in Spiral Dynamics (1996), who gave the levels their colours. Ken Wilber’s Integral Theory uses a similar spectrum."
        caveat="Popular in coaching and leadership, but there is little independent research testing it, and Graves’ original data was never fully published. Treat it as a useful lens, not a measurement." />
    </>
  );
}

// ───────────── Kegan ─────────────

function KeganMap() {
  const [n, setN] = useState(3);
  const k = KEGAN[n - 1];
  const short = ['Impulsive', 'Imperial', 'Socialized', 'Self-authoring', 'Self-transforming'];
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 340 262" label={`Kegan’s five orders of mind as a staircase. Selected: ${k.name}.`} max="28rem">
          {KEGAN.map((o, i) => {
            const h = 80 + i * 38, x = 12 + i * 64, on = o.n === n;
            return (
              <g key={o.n} {...pressable(o.name, () => setN(o.n), on)}>
                <rect x={x} y={254 - h} width={60} height={h} rx={4} fill={PAL[0]} fillOpacity={on ? 0.7 : 0.15 + i * 0.07} stroke={on ? TEXT : 'none'} strokeWidth={2} />
                <T x={x + 30} y={254 - h + 16} size={14} weight={700}>{o.n}</T>
                <T x={x + 30} y={248} size={9.5} anchor="start" weight={on ? 700 : 500} rotate={-90}>{short[i]}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${k.n}. ${k.name}`} color={PAL[0]}>
          <p className="text-xs opacity-75">{k.age}</p>
          <p><b>Can step back and see:</b> {k.object}</p>
          <p><b>Can’t yet see (is caught up in):</b> {k.subject}</p>
          <p><b>With criticism:</b> {k.criticism}</p>
          <p><b>At work:</b> {k.work}</p>
          <p><b>How to help them grow:</b> {k.support}</p>
        </Reading>
        <Hint>Each step turns what you were caught up in into something you can look at.</Hint>
      </Stage>
      <About
        how={['Ask “what is this person caught up in, that they can’t step back from yet?” That is their order of mind.', 'Expecting someone to work from a step they haven’t reached (“just decide for yourself!”) usually fails; support them to reach it.', 'Between half and two-thirds of adults in Kegan’s studies had not fully reached the self-authoring mind, so don’t expect it by default.']}
        source="Harvard psychologist Robert Kegan, The Evolving Self (1982) and In Over Our Heads (1994), later Immunity to Change with Lisa Lahey. Measured with a long “subject–object” interview."
        caveat="One of the best-researched developmental models, though the interview is slow and needs trained scorers. A quick read like this is only a guess." />
    </>
  );
}

// ───────────── Action logics ─────────────

function LogicsMap() {
  const [i, setI] = useState(3);
  const l = ACTION_LOGICS[i];
  return (
    <>
      <Stage>
        <p className="text-sm font-medium">Share of managers at each level</p>
        <div className="flex flex-col gap-1" role="group" aria-label="Leadership action logics">
          {ACTION_LOGICS.map((a, j) => (
            <button key={a.name} type="button" onClick={() => setI(j)} aria-pressed={i === j}
              className={`p-1 rounded-md text-left ${i === j ? 'bg-main_background outline outline-2 outline-border_active' : 'md:hover:bg-field_hover'}`}>
              <Bar label={a.name} value={a.pct} max={40} color={PAL[0]} note={`${a.pct}%`} bold={i === j} />
            </button>
          ))}
        </div>
        <Reading title={`${l.name} (${l.pct}% of managers)`} color={PAL[0]}>
          <p><b>Strength:</b> {l.strength}</p>
          <p><b>Watch out for:</b> {l.weakness}</p>
        </Reading>
        <Hint>Listed from earliest to latest. The later levels are rarer and, in the study, led more successful company changes.</Hint>
      </Stage>
      <About
        how={['Think of a boss or colleague: which description fits how they handle feedback and disagreement?', 'Experts and Achievers make up most managers; Strategists are rare but most able to lead deep change.', 'People can move on: coaching, new kinds of responsibility and honest feedback help.']}
        source="David Rooke and William Torbert, “Seven Transformations of Leadership”, Harvard Business Review (2005), based on thousands of managers who took the Leadership Development Profile. It builds on Jane Loevinger’s and Susanne Cook-Greuter’s research on ego development."
        caveat="The underlying sentence-completion test is well researched; the percentages come from the authors’ own consulting samples." />
    </>
  );
}

// ───────────── Kohlberg ─────────────

function KohlbergMap() {
  const [s, setS] = useState(4);
  const k = KOHLBERG[s - 1];
  const levels = ['Pre-conventional', 'Conventional', 'Post-conventional'];
  return (
    <>
      <Stage>
        <div className="grid grid-cols-3 gap-2">
          {levels.map(l => (
            <div key={l} className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-center">{l}</p>
              {KOHLBERG.filter(x => x.level === l).map(x => (
                <button key={x.stage} type="button" onClick={() => setS(x.stage)} aria-pressed={s === x.stage}
                  className={`p-2 rounded-md border text-xs text-left h-full ${s === x.stage ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
                  <b>{x.stage}.</b> {x.name}
                </button>
              ))}
            </div>
          ))}
        </div>
        <Reading title={`Stage ${k.stage}: ${k.name}`} color={PAL[0]}>
          <p>{k.logic}</p>
          <p><b>Typical answer to the Heinz dilemma:</b> “{k.heinz}”</p>
        </Reading>
        <Hint>Kohlberg looked at the reasons, not the answer: “steal” and “don’t steal” can both come from any stage. Try it in the Read tab.</Hint>
      </Stage>
      <About
        how={['When someone argues about right and wrong, listen for why: punishment, a good deal, what good people do, the law, rights, or universal principles.', 'Most adults reason mainly from stages 3 and 4; arguments from stage 6 can sound naive or threatening to them.', 'Speak one stage above where someone is: research found people are drawn to reasoning just beyond their own.']}
        source="Lawrence Kohlberg (1958 onward), building on Jean Piaget. He asked people to reason through dilemmas like Heinz’s and scored their reasons."
        caveat="Hugely influential. Carol Gilligan criticised it for overlooking an ethics of care, and later research found the top stage very rare; Kohlberg himself dropped stage 6 from scoring." />
    </>
  );
}

// ───────────── Hawkins ─────────────

function HawkinsMap() {
  const max = Math.log10(1000);
  return (
    <>
      <Stage>
        <div className="p-2.5 rounded-md border-2 border-border_active text-sm">
          <b>⚠ Not scientific.</b> Hawkins got these numbers by muscle-testing (applied kinesiology), which fails in controlled trials. It is shown here because it is
          a popular way of talking about “levels of consciousness”, and its ordering of emotions can still be a useful prompt.
        </div>
        <div className="flex gap-4 text-xs flex-wrap" aria-hidden="true">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px]" style={{ background: PAL[1] }} />Below 200: “force”, contracting states</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px]" style={{ background: PAL[2] }} />200 and above: “power”, expanding states</span>
        </div>
        <div className="flex flex-col gap-1" aria-label="Hawkins’ levels from lowest to highest">
          {[...HAWKINS].reverse().map(([name, v]) => (
            <Bar key={name} label={name} value={Math.log10(v)} max={max} color={v < 200 ? PAL[1] : PAL[2]} note={v === 700 ? '700+' : String(v)} />
          ))}
        </div>
        <Hint>Bar lengths use Hawkins’ own log scale. Use it as a vocabulary: is this conversation coming from fear or pride, or from acceptance?</Hint>
      </Stage>
      <About
        how={['Treat it as a ladder of emotional states, not a score for a person.', 'The idea that courage is the turning point (taking responsibility instead of blaming) is a helpful prompt on its own.']}
        source="David R. Hawkins, Power vs. Force (1995). Hugely popular in self-help."
        caveat="No scientific basis for the numbers or the method. Don’t use it to judge anyone’s worth or “level”." />
    </>
  );
}

// ───────────── Alignment ─────────────

function AlignMap() {
  return (
    <>
      <Stage>
        <p className="text-sm opacity-85">Different researchers measured different things, so these line up only roughly. It shows how the maps describe a similar movement.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left">
                <th className="p-2 border-b border-border_color">Spiral Dynamics</th>
                <th className="p-2 border-b border-border_color">Piaget (thinking)</th>
                <th className="p-2 border-b border-border_color">Maslow (main need)</th>
                <th className="p-2 border-b border-border_color">Kegan order</th>
                <th className="p-2 border-b border-border_color">Leadership level</th>
                <th className="p-2 border-b border-border_color">Kohlberg stage</th>
              </tr>
            </thead>
            <tbody>
              {[...ALIGN].reverse().map(a => {
                const s = SPIRAL.find(x => x.id === a.spiral)!;
                return (
                  <tr key={a.spiral}>
                    <td className="p-2 border-b border-border_color">
                      <span className="flex items-center gap-2"><span aria-hidden="true" className="w-3 h-3 rounded-[2px] shrink-0" style={{ background: s.color }} />{s.name}</span>
                    </td>
                    <td className="p-2 border-b border-border_color">{a.piaget}</td>
                    <td className="p-2 border-b border-border_color whitespace-nowrap">{a.maslow}</td>
                    <td className="p-2 border-b border-border_color">{a.kegan}</td>
                    <td className="p-2 border-b border-border_color">{a.logic}</td>
                    <td className="p-2 border-b border-border_color">{a.kohlberg}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Hint>Read from the bottom up. Each row is a rough match, for orientation only.</Hint>
      </Stage>
      <About
        how={['Use whichever map fits the situation: Piaget for how someone reasons, Maslow for what they need, Kegan for how they handle complexity, Kohlberg for moral arguments, leadership levels at work, Spiral for values and culture.', 'The Piaget and Maslow columns are the most approximate: most adults can reason formally in some areas, and needs change with circumstances.']}
        source="The broad correspondence follows the charts in Ken Wilber’s Integral Psychology (2000), which line up Piaget, Maslow, Graves, Kegan, Kohlberg and others, and Susanne Cook-Greuter’s work, simplified. Piaget’s stages describe how people can think; Maslow’s column is the need most often in focus at that level."
        caveat="An orientation aid, not an established equivalence." />
    </>
  );
}

