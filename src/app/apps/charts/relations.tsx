import { useState } from "react";
import SlideSwitch from "@/components/SlideSwitch";
import { About, Hint, PAL, Reading, Stage, Svg, T, TEXT, pressable } from "./ui";

// ═════════════════════════ Thomas–Kilmann conflict modes ═════════════════════════

const MODES = [
  { id: 'competing', name: 'Competing', x: 0.2, y: 0.8, motto: '“My way.”', good: 'Emergencies, unpopular but necessary decisions, protecting yourself from being exploited.', over: 'People stop telling you things; relationships suffer.', color: PAL[7] },
  { id: 'collaborating', name: 'Collaborating', x: 0.8, y: 0.8, motto: '“Let’s find a way that works for both of us.”', good: 'When both sides’ concerns are too important to compromise and there is time to talk.', over: 'Slow decisions on small things that didn’t need it.', color: PAL[2] },
  { id: 'compromising', name: 'Compromising', x: 0.5, y: 0.5, motto: '“Let’s meet in the middle.”', good: 'Time pressure, equal power, or a temporary fix for a complex issue.', over: 'Nobody gets what they really need; problems come back.', color: PAL[3] },
  { id: 'avoiding', name: 'Avoiding', x: 0.2, y: 0.2, motto: '“Not now.”', good: 'Trivial issues, when emotions need to cool down, or when you can’t win.', over: 'Problems grow quietly; important things never get said.', color: PAL[0] },
  { id: 'accommodating', name: 'Accommodating', x: 0.8, y: 0.2, motto: '“Your way.”', good: 'When you are wrong, when it matters more to them, or to build goodwill.', over: 'Resentment builds and your needs are ignored.', color: PAL[4] },
];

export function ConflictModes() {
  const [sel, setSel] = useState('collaborating');
  const X0 = 52, X1 = 300, Y0 = 14, Y1 = 262;
  const sx = (x: number) => X0 + x * (X1 - X0), sy = (y: number) => Y1 - y * (Y1 - Y0);
  const m = MODES.find(x => x.id === sel)!;
  return (
    <>
      <Stage>
        <Svg viewBox="0 0 310 300" label="Thomas–Kilmann conflict modes: assertiveness against cooperativeness">
          <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke={TEXT} strokeWidth={1} />
          <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke={TEXT} strokeWidth={1} />
          {MODES.map(md => (
            <g key={md.id} {...pressable(md.name, () => setSel(md.id), md.id === sel)}>
              <circle cx={sx(md.x)} cy={sy(md.y)} r={md.id === 'compromising' ? 39 : 41} fill={md.color} fillOpacity={md.id === sel ? 0.6 : 0.2} stroke="rgba(var(--main_background))" strokeWidth={2} />
              <T x={sx(md.x)} y={sy(md.y)} size={9.5} weight={md.id === sel ? 700 : 600}>{md.name}</T>
            </g>
          ))}
          <T x={(X0 + X1) / 2} y={Y1 + 14} size={10} weight={600}>Cooperativeness: meeting their needs →</T>
          <T x={X0 - 12} y={(Y0 + Y1) / 2} size={10} weight={600} rotate={-90}>Assertiveness: meeting my needs →</T>
          <T x={X0 + 4} y={Y1 + 28} size={9} anchor="start" opacity={0.6}>Low</T>
          <T x={X1} y={Y1 + 28} size={9} anchor="end" opacity={0.6}>High</T>
        </Svg>
        <Reading title={`${m.name}: ${m.motto}`} color={m.color}>
          <p><b>Useful for:</b> {m.good}</p>
          <p><b>If overused:</b> {m.over}</p>
        </Reading>
        <Hint>Tap a mode. Which one do you fall back on under stress?</Hint>
      </Stage>
      <About
        how={['Everyone uses all five; trouble comes from using one for everything.', 'Before a difficult conversation, choose a mode on purpose: how important is the issue, and how important is the relationship?', 'Collaborating takes the most time and trust, so save it for what matters.']}
        source="Kenneth W. Thomas and Ralph H. Kilmann (1974), developed from Robert Blake and Jane Mouton’s managerial grid (1964)."
        caveat="Widely used in workplaces and reasonably supported as a description of conflict styles; the questionnaire version is commercial." />
    </>
  );
}

// ═════════════════════════ Drama triangle and TED ═════════════════════════

const ROLES = {
  drama: [
    { id: 'persecutor', name: 'Persecutor', line: '“It’s all your fault.”', text: 'Blames, criticises, controls, keeps the other person down.', color: PAL[7] },
    { id: 'rescuer', name: 'Rescuer', line: '“Let me fix it for you.”', text: 'Helps without being asked, feels needed, keeps the victim dependent and neglects their own needs.', color: PAL[1] },
    { id: 'victim', name: 'Victim', line: '“Poor me.”', text: 'Feels helpless and stuck, waits to be rescued, avoids responsibility.', color: PAL[0] },
  ],
  ted: [
    { id: 'persecutor', name: 'Challenger', line: '“What will you do about it?”', text: 'Holds people accountable and sets clear boundaries, without attacking them.', color: PAL[3] },
    { id: 'rescuer', name: 'Coach', line: '“What do you think would help?”', text: 'Asks questions and supports people to find their own way, rather than fixing it for them.', color: PAL[2] },
    { id: 'victim', name: 'Creator', line: '“What do I want, and what is one step toward it?”', text: 'Focuses on outcomes, owns their choices and takes small steps.', color: PAL[6] },
  ],
} as const;

export function DramaTriangle() {
  const [mode, setMode] = useState<'drama' | 'ted'>('drama');
  const [sel, setSel] = useState<'persecutor' | 'rescuer' | 'victim'>('victim');
  const pos = { persecutor: [60, 50], rescuer: [260, 50], victim: [160, 230] } as const;
  const roles = ROLES[mode];
  const r = roles.find(x => x.id === sel)!;
  const from = ROLES.drama.find(x => x.id === sel)!;
  return (
    <>
      <Stage>
        <SlideSwitch label="Which triangle" value={mode} onChange={setMode}
          options={[{ id: 'drama', label: 'Drama triangle' }, { id: 'ted', label: 'The way out' }]} />
        <Svg viewBox="0 0 320 270" label={`${mode === 'drama' ? 'Drama triangle' : 'Empowerment dynamic'}. Selected: ${r.name}.`}>
          <polygon points={`${pos.persecutor.join(',')} ${pos.rescuer.join(',')} ${pos.victim.join(',')}`} fill="none" stroke={TEXT} strokeOpacity={0.45} strokeWidth={2} />
          {roles.map(role => {
            const [x, y] = pos[role.id];
            const on = role.id === sel;
            return (
              <g key={role.id} {...pressable(role.name, () => setSel(role.id), on)}>
                <circle cx={x} cy={y} r={40} fill="rgba(var(--main_background))" />
                <circle cx={x} cy={y} r={40} fill={role.color} fillOpacity={on ? 0.65 : 0.22} stroke="rgba(var(--main_background))" strokeWidth={2.5} />
                <T x={x} y={y} size={11.5} weight={700}>{role.name}</T>
              </g>
            );
          })}
        </Svg>
        <Reading title={`${r.name}: ${r.line}`} color={r.color}>
          <p>{r.text}</p>
          {mode === 'ted' && <p className="text-xs opacity-80">Replaces the {from.name.toLowerCase()} role in the drama triangle.</p>}
          {mode === 'drama' && <p className="text-xs opacity-80">People switch roles fast: a rescuer who isn’t thanked often turns persecutor or victim.</p>}
        </Reading>
        <Hint>Switch to “The way out” to see the healthy version of each role.</Hint>
      </Stage>
      <About
        how={['In a recurring argument, ask which corner you are standing in.', 'You can leave the triangle from any corner: victim to creator, persecutor to challenger, rescuer to coach.', 'Notice the pull to rescue: helping is good, taking over is not.']}
        source="Stephen Karpman’s drama triangle (1968), from transactional analysis. “The Empowerment Dynamic” (TED*) is by David Emerald (2005)."
        caveat="A clinical and coaching model, not a measured one, but very useful for spotting unhelpful patterns." />
    </>
  );
}
