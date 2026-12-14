import { useMemo, useState } from "react";
import { COMPLEXITY_QS, HEINZ_ORDER, KEGAN, KOHLBERG, SPIRAL } from "@/utils/perspectiveData";
import { About, Bar, Hint, PAL, Pick, Reading, Stage, Svg, T, TEXT, LINE, pill } from "./ui";

type Mode = 'says' | 'complexity' | 'heinz';

export default function ReadView() {
  const [mode, setMode] = useState<Mode>('says');
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">
        Three quick ways to understand where someone is coming from. Think of one person and one recent conversation.
        Each tool reads a moment, not the whole person, so treat the result as a guess to test, not a label.
      </p>
      <Pick label="Tool" value={mode} onChange={setMode} options={[
        { id: 'says', label: 'What they say' },
        { id: 'complexity', label: 'How much complexity they can hold' },
        { id: 'heinz', label: 'How they reason about right and wrong' },
      ]} />
      {mode === 'says' ? <Says /> : mode === 'complexity' ? <Complexity /> : <Heinz />}
    </div>
  );
}

// ───────────── What they say (Spiral Dynamics) ─────────────

const LEVELS = SPIRAL.filter(s => s.says.length);
/** Statements mixed across levels in a fixed order, so the level isn’t obvious from position. */
const STATEMENTS = [0, 1, 2, 3].flatMap(j => LEVELS.map((_, i) => LEVELS[(i * 3 + j * 2) % LEVELS.length]).map(l => ({ level: l.id, text: l.says[j] })));

function Says() {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (t: string) => setPicked(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t]);
  const counts = LEVELS.map(l => STATEMENTS.filter(s => s.level === l.id && picked.includes(s.text)).length);
  const top = Math.max(...counts);
  const leaders = top ? LEVELS.filter((_, i) => counts[i] === top) : [];

  return (
    <>
      <Stage>
        <p className="text-sm font-medium">Tap everything they have said, or would say:</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Statements">
          {STATEMENTS.map(s => (
            <button key={s.text} type="button" className={pill(picked.includes(s.text))} aria-pressed={picked.includes(s.text)} onClick={() => toggle(s.text)}>
              “{s.text}”
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1" aria-label="Statements picked per level">
          {[...LEVELS].reverse().map(l => {
            const c = counts[LEVELS.indexOf(l)];
            return <Bar key={l.id} label={l.name} value={c} max={4} color={l.color} note={`${c}/4`} bold={leaders.includes(l)} />;
          })}
        </div>
        {leaders.length ? (
          <Reading title={`Mostly speaking from ${leaders.map(l => l.name).join(' and ')}`} color={leaders[0].color}>
            {leaders.map(l => (
              <div key={l.id} className="flex flex-col gap-1">
                <p><b>{l.name} ({l.theme.toLowerCase()}):</b> {l.worldview}</p>
                <p><b>To reach them:</b> {l.talk}</p>
                <p><b>In a conflict:</b> {l.conflict}</p>
              </div>
            ))}
            <p className="text-xs opacity-75">People speak from different levels at home, at work and about politics. Picks spread across several levels are normal.</p>
            <button type="button" className="self-start text-xs underline opacity-80" onClick={() => setPicked([])}>Clear</button>
          </Reading>
        ) : (
          <Reading title="Pick a few statements">
            <p>The chart shows which Spiral Dynamics level their words come from most. See the Levels tab for what each level means.</p>
          </Reading>
        )}
      </Stage>
      <About
        how={['Use it before an important conversation, then talk in the language of their main level.', 'Try it on yourself: which of these do you say most?', 'If someone uses two neighbouring levels, they may be moving from one to the next.']}
        source="Statements written for this app to illustrate each Spiral Dynamics level (Graves, Beck and Cowan)."
        caveat="Not a validated test. A handful of sentences can’t place a person; use it to start curiosity, not to decide who someone is." />
    </>
  );
}

// ───────────── How much complexity (after Kegan) ─────────────

function Complexity() {
  const [answers, setAnswers] = useState<(number | null)[]>(COMPLEXITY_QS.map(() => null));
  const given = answers.filter((a): a is number => a !== null);
  const avg = given.length ? given.reduce((a, b) => a + b, 0) / given.length : null;
  const spread = given.length ? Math.max(...given) - Math.min(...given) : 0;
  const order = avg === null ? null : KEGAN[Math.round(avg) - 1];
  const sx = (o: number) => 30 + ((o - 2) / 3) * 280;

  return (
    <>
      <Stage>
        <p className="text-sm">Answer for one person you know, thinking of how they <i>usually</i> are.</p>
        {COMPLEXITY_QS.map((q, qi) => (
          <div key={q.q} className="flex flex-col gap-1.5 text-sm" role="group" aria-label={q.q}>
            <p className="font-medium">{qi + 1}. {q.q}</p>
            <div className="grid sm:grid-cols-2 gap-1.5">
              {q.options.map(([o, text]) => (
                <button key={text} type="button" aria-pressed={answers[qi] === o} onClick={() => setAnswers(a => a.map((x, j) => j === qi ? o : x))}
                  className={`p-2 rounded-md border text-left text-sm ${answers[qi] === o ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
                  {text}
                </button>
              ))}
            </div>
          </div>
        ))}
        <Svg viewBox="0 0 340 74" label={avg === null ? 'No answers yet' : `Estimated order of mind about ${avg.toFixed(1)}: ${order?.name}`} max="32rem">
          <line x1={sx(2)} x2={sx(5)} y1={30} y2={30} stroke={LINE} strokeWidth={6} strokeLinecap="round" />
          {[2, 3, 4, 5].map(o => (
            <g key={o}>
              <line x1={sx(o)} x2={sx(o)} y1={22} y2={38} stroke={TEXT} strokeOpacity={0.4} />
              <T x={sx(o)} y={52} size={9.5} weight={order?.n === o ? 700 : 400}>{KEGAN[o - 1].name.replace(' mind', '')}</T>
              <T x={sx(o)} y={66} size={8.5} opacity={0.6}>{o}</T>
            </g>
          ))}
          {given.map((g, i) => <circle key={i} cx={sx(g)} cy={14} r={3} fill={PAL[0]} fillOpacity={0.6} />)}
          {avg !== null && <circle cx={sx(avg)} cy={30} r={8} fill={PAL[0]} stroke="rgba(var(--main_background))" strokeWidth={2.5} />}
        </Svg>
        {order ? (
          <Reading title={`Closest to the ${order.name.toLowerCase()} (${given.length} of ${COMPLEXITY_QS.length} answered)`} color={PAL[0]}>
            <p><b>They can step back from:</b> {order.object}</p>
            <p><b>They may be caught up in:</b> {order.subject}</p>
            <p><b>How to work with them:</b> {order.support}</p>
            {spread >= 2 && <p>The answers are spread out: they may be between orders, or different in different parts of life.</p>}
          </Reading>
        ) : (
          <Reading title="Answer a few questions">
            <p>The small dots are single answers; the big dot is the overall estimate on Kegan’s scale.</p>
          </Reading>
        )}
      </Stage>
      <About
        how={['Use the result to choose how to explain things: socialized minds need to know where others stand; self-authoring minds want the reasons.', 'Don’t share a “score” with the person; use it to adjust how you support them.', 'Try answering for yourself as honestly as you can.']}
        source="Questions written for this app, based on Robert Kegan’s orders of mind and his subject–object interview."
        caveat="An informal guess, not Kegan’s interview. Your view of someone is also shaped by your own order of mind." />
    </>
  );
}

// ───────────── Heinz dilemma (Kohlberg) ─────────────

function Heinz() {
  const [pick, setPick] = useState<number | null>(null);
  const reasons = useMemo(() => HEINZ_ORDER.map(i => KOHLBERG[i]), []);
  const k = pick === null ? null : KOHLBERG[pick];
  return (
    <>
      <Stage>
        <div className="text-sm flex flex-col gap-2 p-3 rounded-md bg-main_background border border-border_color">
          <p className="font-semibold">The Heinz dilemma</p>
          <p>A woman is dying of a rare cancer. One drug might save her. The chemist who discovered it charges ten times what it cost him to make.
            Her husband, Heinz, borrows from everyone he knows but raises only half the price. The chemist refuses to sell it cheaper or let him pay later.
            In desperation, Heinz thinks about breaking in to steal the drug.</p>
          <p className="font-medium">Should he? Which reason is closest to how they (or you) would answer?</p>
        </div>
        <div className="flex flex-col gap-1.5" role="group" aria-label="Reasons">
          {reasons.map(r => (
            <button key={r.stage} type="button" aria-pressed={pick === r.stage - 1} onClick={() => setPick(r.stage - 1)}
              className={`p-2 rounded-md border text-left text-sm ${pick === r.stage - 1 ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color bg-main_background md:hover:bg-field_hover'}`}>
              “{r.heinz}”
            </button>
          ))}
        </div>
        {k ? (
          <Reading title={`Stage ${k.stage}: ${k.name} (${k.level.toLowerCase()})`} color={PAL[0]}>
            <p>{k.logic}</p>
            <p>
              {k.stage <= 2 ? 'To persuade someone reasoning like this, talk about concrete consequences and fair deals.'
                : k.stage <= 4 ? 'To persuade someone reasoning like this, talk about what good people do, duty and keeping society working.'
                  : 'To persuade someone reasoning like this, talk about rights, fairness for everyone and principles.'}
            </p>
            <p className="text-xs opacity-75">Kohlberg scored the reason, not the yes or no: each stage can argue either way.</p>
          </Reading>
        ) : (
          <Hint>Pick the reason that sounds most like them. The answer “steal” or “don’t steal” doesn’t matter; the reasoning does.</Hint>
        )}
      </Stage>
      <About
        how={['Use other everyday dilemmas too: a found wallet, a friend cheating in an exam, a bribe to get a document faster.', 'Ask “why?” at least twice: the first reason people give is often not the deepest one.']}
        source="Lawrence Kohlberg’s classic interview dilemma (1958). The reasons here are written for this app, one per stage."
        caveat="Kohlberg’s scoring used long interviews across many dilemmas. One choice is just a hint." />
    </>
  );
}
