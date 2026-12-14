import { useState } from "react";
import { COMPASS, FOUNDATIONS, type FoundationId } from "@/utils/perspectiveData";
import { About, AgreeScale, BG, Hint, LINE, PAL, Pick, Reading, Stage, Svg, T, TEXT } from "./ui";

type Who = 'me' | 'them';
type Part = 'foundations' | 'map' | 'reframe';
type Answers = Record<Who, (number | null)[]>;

const WHO_LABEL: Record<Who, string> = { me: 'You', them: 'Them' };
const WHO_COLOR: Record<Who, string> = { me: PAL[0], them: PAL[1] };

const mean = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Average agreement (0–4) for each foundation, or null when none of its items are answered. */
function foundationScores(a: (number | null)[]): Record<FoundationId, number | null> {
  return Object.fromEntries(FOUNDATIONS.map((f, i) => [f.id, mean([a[i * 2], a[i * 2 + 1]])])) as Record<FoundationId, number | null>;
}

/** Which typical profile from Haidt and colleagues’ research a set of scores looks most like. */
function profile(s: Record<FoundationId, number | null>) {
  const ind = mean([s.care, s.fairness]), bind = mean([s.loyalty, s.authority, s.sanctity]), lib = s.liberty;
  if (ind === null || bind === null) return null;
  if (lib !== null && lib >= 3 && lib >= ind && lib - bind >= 1)
    return { name: 'Libertarian-leaning pattern', text: 'Freedom from control comes first, with less weight on care and on the group foundations. In the research this is most common among libertarians.' };
  if (ind - bind >= 1)
    return { name: 'Progressive-leaning pattern', text: 'Care and fairness count much more than loyalty, authority and sanctity. In the research this is most common among people who lean progressive or left-liberal.' };
  if (bind >= ind - 0.25)
    return { name: 'Conservative-leaning pattern', text: 'All the foundations count, including loyalty, authority and sanctity. In the research this is most common among people who lean conservative or traditional.' };
  return { name: 'Mixed pattern', text: 'Somewhere between the typical progressive and conservative profiles.' };
}

/** Position on the two axes, each −2 to +2, from answers stored as 0–4. */
function compassPoint(a: (number | null)[]) {
  const axis = (k: 'econ' | 'social') => mean(COMPASS.map((c, i) => c.axis === k && a[i] !== null ? c.sign * ((a[i] as number) - 2) : null));
  const x = axis('econ'), y = axis('social');
  return x === null || y === null ? null : { x, y };
}

function quadrant(p: { x: number; y: number }) {
  if (Math.abs(p.x) < 0.5 && Math.abs(p.y) < 0.5) return 'near the centre';
  return `${p.y >= 0 ? 'authoritarian' : 'libertarian'}-${p.x >= 0 ? 'right' : 'left'}`;
}

export default function ValuesView() {
  const [part, setPart] = useState<Part>('foundations');
  const [who, setWho] = useState<Who>('them');
  const [mf, setMf] = useState<Answers>({ me: FOUNDATIONS.flatMap(() => [null, null]), them: FOUNDATIONS.flatMap(() => [null, null]) });
  const [cp, setCp] = useState<Answers>({ me: COMPASS.map(() => null), them: COMPASS.map(() => null) });

  const whoPicker = (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium">Answering as</p>
      <Pick label="Answering as" value={who} onChange={setWho} options={[{ id: 'them', label: 'Someone else (how they would answer)' }, { id: 'me', label: 'Me' }]} />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">
        Most political arguments are really about different moral priorities. Fill these in for someone you disagree with (as you think they would answer),
        and for yourself, to see where you actually differ and how to talk across the gap. Nothing is saved.
      </p>
      <Pick label="Part" value={part} onChange={setPart} options={[
        { id: 'foundations', label: 'Moral foundations' },
        { id: 'map', label: 'Political map' },
        { id: 'reframe', label: 'How to talk to them' },
      ]} />
      {part === 'foundations' ? (
        <Foundations who={who} picker={whoPicker} answers={mf} set={(i, v) => setMf(a => ({ ...a, [who]: a[who].map((x, j) => j === i ? v : x) }))} />
      ) : part === 'map' ? (
        <PoliticalMap who={who} picker={whoPicker} answers={cp} set={(i, v) => setCp(a => ({ ...a, [who]: a[who].map((x, j) => j === i ? v : x) }))} />
      ) : (
        <Reframe answers={mf} />
      )}
    </div>
  );
}

// ───────────── Moral foundations ─────────────

function Foundations({ who, picker, answers, set }: { who: Who; picker: React.ReactNode; answers: Answers; set: (i: number, v: number) => void }) {
  const scores = { me: foundationScores(answers.me), them: foundationScores(answers.them) };
  const shown = (['me', 'them'] as Who[]).filter(w => answers[w].some(a => a !== null));
  const done = answers[who].filter(a => a !== null).length;

  return (
    <>
      <Stage>
        {picker}
        <p className="text-sm opacity-75">{done} of {answers[who].length} answered for {who === 'me' ? 'you' : 'them'}.</p>
        <div className="flex flex-col gap-4">
          {FOUNDATIONS.flatMap((f, fi) => f.items.map((text, k) => (
            <AgreeScale key={text} label={text} value={answers[who][fi * 2 + k]} onChange={v => set(fi * 2 + k, v)} />
          )))}
        </div>
      </Stage>
      <Stage>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-semibold">What matters most</h3>
          <div className="flex gap-3 text-xs" aria-hidden="true">
            {(['me', 'them'] as Who[]).map(w => (
              <span key={w} className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px]" style={{ background: WHO_COLOR[w] }} />{WHO_LABEL[w]}</span>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2.5" role="table" aria-label="Moral foundation scores from 0 to 4">
          {FOUNDATIONS.map(f => (
            <div key={f.id} role="row" className="grid grid-cols-[6rem_1fr] gap-2 items-center text-sm">
              <span role="rowheader" title={f.about}>{f.name}</span>
              <div className="flex flex-col gap-1">
                {(['me', 'them'] as Who[]).map(w => {
                  const v = scores[w][f.id];
                  return (
                    <div key={w} role="cell" className="grid grid-cols-[1fr_2rem] items-center gap-2" aria-label={`${WHO_LABEL[w]}: ${v === null ? 'not answered' : v.toFixed(1)}`}>
                      <span className="h-2.5 rounded-[4px] bg-main_background border border-border_color overflow-hidden">
                        <span className="block h-full rounded-r-[4px]" style={{ width: `${((v ?? 0) / 4) * 100}%`, background: WHO_COLOR[w] }} />
                      </span>
                      <span className="text-xs text-right tabular-nums opacity-75">{v === null ? '—' : v.toFixed(1)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {shown.length ? shown.map(w => {
          const p = profile(scores[w]);
          return (
            <Reading key={w} title={`${WHO_LABEL[w]}: ${p ? p.name : 'answer a few more'}`} color={WHO_COLOR[w]}>
              <p>{p ? p.text : 'Answer at least one item each for care or fairness and for loyalty, authority or sanctity.'}</p>
            </Reading>
          );
        }) : <Hint>Answer the statements above to see the profile. 0 = don’t agree at all, 4 = agree strongly.</Hint>}
      </Stage>
      <About
        how={['People rarely change their minds because of facts that ignore what they care about. Find their strongest foundation first.', 'Compare yourself and them: the foundations where your bars differ most are where arguments go round in circles.', 'Then use “How to talk to them” to frame your point in their moral language.']}
        source="Moral Foundations Theory: Jonathan Haidt, Jesse Graham, Craig Joseph and colleagues (2004 onward), popularised in Haidt’s The Righteous Mind (2012). Liberty was added in 2012. The statements here are our own, inspired by the Moral Foundations Questionnaire."
        caveat="The theory is widely researched; the link between foundations and politics replicates in many countries, though less strongly outside the US. Twelve statements give only a rough picture." />
    </>
  );
}

// ───────────── Political map ─────────────

function PoliticalMap({ who, picker, answers, set }: { who: Who; picker: React.ReactNode; answers: Answers; set: (i: number, v: number) => void }) {
  const pts = { me: compassPoint(answers.me), them: compassPoint(answers.them) };
  const S = 260, X0 = 40, Y0 = 20;
  const px = (x: number) => X0 + ((x + 2) / 4) * S, py = (y: number) => Y0 + ((2 - y) / 4) * S;
  const both = pts.me && pts.them;
  const quads = [
    { x: X0, y: Y0, c: PAL[7], label: 'Authoritarian left' }, { x: X0 + S / 2, y: Y0, c: PAL[0], label: 'Authoritarian right' },
    { x: X0, y: Y0 + S / 2, c: PAL[2], label: 'Libertarian left' }, { x: X0 + S / 2, y: Y0 + S / 2, c: PAL[3], label: 'Libertarian right' },
  ];

  return (
    <>
      <Stage>
        {picker}
        <div className="flex flex-col gap-4">
          {COMPASS.map((c, i) => <AgreeScale key={c.text} label={`${i + 1}. ${c.text}`} value={answers[who][i]} onChange={v => set(i, v)} />)}
        </div>
      </Stage>
      <Stage>
        <div className="flex gap-4 text-xs justify-end" aria-hidden="true">
          <span className="flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill={TEXT} /></svg>You</span>
          <span className="flex items-center gap-1.5"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill={BG} stroke={TEXT} strokeWidth="2" /></svg>Them</span>
        </div>
        <Svg viewBox="0 0 340 330" label={`Political map. You: ${pts.me ? quadrant(pts.me) : 'not answered'}. Them: ${pts.them ? quadrant(pts.them) : 'not answered'}.`} max="28rem">
          {quads.map(q => (
            <g key={q.label}>
              <rect x={q.x} y={q.y} width={S / 2} height={S / 2} fill={q.c} fillOpacity={0.1} />
              <T x={q.x + S / 4} y={q.y + (q.y === Y0 ? 14 : S / 2 - 14)} size={9} opacity={0.7}>{q.label}</T>
            </g>
          ))}
          <rect x={X0} y={Y0} width={S} height={S} fill="none" stroke={LINE} />
          <line x1={X0} x2={X0 + S} y1={Y0 + S / 2} y2={Y0 + S / 2} stroke={TEXT} strokeOpacity={0.45} />
          <line x1={X0 + S / 2} x2={X0 + S / 2} y1={Y0} y2={Y0 + S} stroke={TEXT} strokeOpacity={0.45} />
          <T x={X0 + S / 2} y={Y0 + S + 14} size={9.5} weight={600}>← Economic equality · Free market →</T>
          <T x={X0 - 14} y={Y0 + S / 2} size={9.5} weight={600} rotate={-90}>← Personal freedom · Authority →</T>
          {both && <line x1={px(pts.me!.x)} y1={py(pts.me!.y)} x2={px(pts.them!.x)} y2={py(pts.them!.y)} stroke={TEXT} strokeOpacity={0.4} strokeDasharray="4 3" />}
          {pts.them && <circle cx={px(pts.them.x)} cy={py(pts.them.y)} r={7} fill={BG} stroke={TEXT} strokeWidth={2.5} />}
          {pts.me && <circle cx={px(pts.me.x)} cy={py(pts.me.y)} r={7} fill={TEXT} stroke={BG} strokeWidth={2} />}
        </Svg>
        {pts.me || pts.them ? (
          <Reading title="Where you each sit">
            {(['me', 'them'] as Who[]).map(w => pts[w] && (
              <p key={w}><b>{WHO_LABEL[w]}:</b> {quadrant(pts[w]!)} (economic {pts[w]!.x.toFixed(1)}, social {pts[w]!.y.toFixed(1)}, each from −2 to +2).</p>
            ))}
            {both && (() => {
              const dx = Math.abs(pts.me!.x - pts.them!.x), dy = Math.abs(pts.me!.y - pts.them!.y);
              return <p>The bigger gap is on <b>{dx >= dy ? 'economic' : 'social'}</b> questions ({Math.max(dx, dy).toFixed(1)} apart). That is where conversations will feel most heated; start with the questions where you are close.</p>;
            })()}
          </Reading>
        ) : (
          <Hint>Answer at least one economic and one social statement to place a dot.</Hint>
        )}
      </Stage>
      <About
        how={['Two axes show that “left vs right” mixes two separate questions: who should control the economy, and how much the state should control personal life.', 'Plot yourself and someone you disagree with. You are often closer on one axis than you think.']}
        source="The two-axis idea comes from David Nolan’s chart (1969) and was popularised by the Political Compass website. The statements here are our own."
        caveat="Not a validated test. Real views are issue by issue and depend on the country; ten statements only give a rough position." />
    </>
  );
}

// ───────────── Moral reframing ─────────────

function Reframe({ answers }: { answers: Answers }) {
  const them = foundationScores(answers.them), me = foundationScores(answers.me);
  const ranked = FOUNDATIONS.filter(f => them[f.id] !== null).sort((a, b) => (them[b.id] ?? 0) - (them[a.id] ?? 0));
  const [pick, setPick] = useState<FoundationId>(ranked[0]?.id ?? 'care');
  const f = FOUNDATIONS.find(x => x.id === pick)!;
  const gaps = FOUNDATIONS.filter(x => me[x.id] !== null && them[x.id] !== null && Math.abs((me[x.id] ?? 0) - (them[x.id] ?? 0)) >= 1.5);

  return (
    <>
      <Stage>
        <p className="text-sm">
          {ranked.length ? <>From your answers for them, they care most about <b>{ranked.slice(0, 2).map(x => x.name.toLowerCase()).join(' and ')}</b>.</> : 'Fill in Moral foundations for them first, or pick what you think they care about most:'}
        </p>
        <Pick label="Their strongest value" value={pick} onChange={setPick} options={FOUNDATIONS.map(x => ({ id: x.id, label: x.name }))} />
        <Reading title={`Speaking to ${f.name.toLowerCase()}`} color={PAL[1]}>
          <p>{f.about}</p>
          <p><b>Frame your point:</b> {f.frame}</p>
          <p><b>Words that tend to land:</b> {f.words}</p>
          <p><b>Avoid:</b> {f.avoid}</p>
        </Reading>
        {gaps.length > 0 && (
          <Reading title="Where you differ most">
            {gaps.map(g => (
              <p key={g.id}>
                You weigh <b>{g.name.toLowerCase()}</b> {(me[g.id] ?? 0) > (them[g.id] ?? 0) ? 'more' : 'less'} than they do.{' '}
                {(me[g.id] ?? 0) > (them[g.id] ?? 0) ? 'Arguments that rely on it may not move them.' : 'If you skip over it, they may feel you are ignoring something important; acknowledge it.'}
              </p>
            ))}
          </Reading>
        )}
        <div className="text-sm p-3 rounded-md border border-border_color bg-main_background flex flex-col gap-1">
          <p className="font-semibold">Example</p>
          <p>Arguing for cleaner rivers to someone who values <b>sanctity</b> and <b>loyalty</b>: not “it’s about the planet”, but “our rivers are sacred and our town should be proud of keeping them clean”.</p>
        </div>
      </Stage>
      <About
        how={['Keep your position; change the reasons you lead with.', 'Be sincere: only use a frame you can honestly stand behind.', 'Listen first. People are more open after they feel understood.']}
        source="Moral reframing: Matthew Feinberg and Robb Willer’s experiments (2015, 2019) found that arguments framed in the other side’s moral values were more persuasive on issues from the environment to the economy."
        caveat="Effects in studies are real but modest. It opens a door; it doesn’t guarantee agreement." />
    </>
  );
}
