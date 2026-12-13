'use client'

import { useMemo, useState } from "react";
import { CATEGORIES, ageOn, remainingLife, type CategoryId, type Profile } from "@/utils/timeUtils";
import Switch from "@/components/SlideSwitch";
import { Legend, Stat, card, field } from "./ui";

const colorOf = (id: CategoryId) => CATEGORIES.find(c => c.id === id)!.color;
const nameOf = (id: CategoryId | 'free') => (id === 'free' ? 'Free time' : CATEGORIES.find(c => c.id === id)!.name);

export default function LifeView({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const [mode, setMode] = useState<'plain' | 'ahead'>('plain');
  const age = ageOn(profile.birthDate);
  const set = (k: keyof Profile, v: string | number) => onChange({ ...profile, [k]: v });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <section className={`${card} grid gap-3 sm:grid-cols-3`} aria-label="About you">
        <label className="flex flex-col gap-1 text-sm">
          Date of birth
          <input type="date" max={today} value={profile.birthDate} onChange={e => set('birthDate', e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Expected lifespan (years)
          <input type="number" min={1} max={120} value={profile.lifeExpectancy}
            onChange={e => set('lifeExpectancy', Math.min(120, Math.max(1, Math.round(Number(e.target.value)) || 1)))} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Stop working at age
          <input type="number" min={1} max={120} value={profile.retireAge}
            onChange={e => set('retireAge', Math.min(120, Math.max(1, Number(e.target.value) || 1)))} className={field} />
        </label>
        <p className="sm:col-span-3 text-xs opacity-60">
          72 years is roughly the average life expectancy in India today. Change it to whatever feels right for you.
        </p>
      </section>

      {age === null ? (
        <p className={`${card} text-sm text-center opacity-80 py-8`}>Enter your date of birth to see your life in weeks.</p>
      ) : (
        <LifeDetails profile={profile} age={age} mode={mode} setMode={setMode} />
      )}
    </>
  );
}

function LifeDetails({ profile, age, mode, setMode }: {
  profile: Profile; age: number; mode: 'plain' | 'ahead'; setMode: (m: 'plain' | 'ahead') => void;
}) {
  const years = profile.lifeExpectancy;
  const totalWeeks = years * 52;
  const lived = Math.min(totalWeeks, Math.floor(age * 52));
  const left = totalWeeks - lived;
  const { yearsLeft, split } = useMemo(() => remainingLife(profile, age), [profile, age]);

  // Weeks ahead, coloured in proportion to how they'd be spent (not a calendar).
  const ahead = useMemo(() => {
    const total = split.reduce((t, s) => t + s.years, 0) || 1;
    const out: (CategoryId | 'free')[] = [];
    let acc = 0;
    for (const s of split) {
      acc += s.years;
      const until = Math.round((acc / total) * left);
      while (out.length < until) out.push(s.id);
    }
    while (out.length < left) out.push('free');
    return out;
  }, [split, left]);

  const cell = (week: number) => {
    if (week < lived) return <span key={week} className="block aspect-square rounded-[1px] bg-accent_color_hover" />;
    if (week === lived) return <span key={week} title="This week" className="block aspect-square rounded-[1px] bg-red-600 ring-1 ring-red-600" />;
    const id = mode === 'ahead' ? ahead[week - lived] : 'free';
    return id === 'free'
      ? <span key={week} className="block aspect-square rounded-[1px] border border-border_color" />
      : <span key={week} className="block aspect-square rounded-[1px]" style={{ backgroundColor: colorOf(id) }} />;
  };

  return (
    <>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Stat label="Age" value={age.toFixed(1)} sub="years" />
        <Stat label="Weeks lived" value={lived.toLocaleString('en-IN')} sub={`${Math.round((lived / totalWeeks) * 100)}% of ${years} years`} />
        <Stat label="Weeks left" value={left.toLocaleString('en-IN')} sub={`about ${yearsLeft.toFixed(1)} years`} />
        <Stat label="Weekends left" value={Math.max(0, Math.floor(yearsLeft * 52)).toLocaleString('en-IN')} sub="Saturdays to enjoy" />
      </div>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="weeks-h">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-0.5">
            <h2 id="weeks-h" className="font-semibold">Your life in weeks</h2>
            <p className="text-xs opacity-70">Each row is a year, each box a week. Filled boxes are behind you.</p>
          </div>
          <Switch label="Show weeks ahead" value={mode} onChange={setMode}
            options={[{ id: 'plain', label: 'Weeks' }, { id: 'ahead', label: 'Ahead' }]} />
        </div>
        {mode === 'ahead' && (
          <p className="text-xs opacity-70 -mt-1">
            Weeks ahead are coloured in proportion to how today’s habits would spend them, not on a calendar.
            After you stop working, work and travel time turns into free time.
          </p>
        )}
        <div role="img" aria-label={`${lived} weeks lived, ${left} weeks left out of ${totalWeeks}`} className="flex flex-col gap-[1px] sm:gap-[2px]">
          {Array.from({ length: years }, (_, y) => (
            <div key={y} className="flex items-center gap-1.5">
              <span className="w-5 text-[0.6rem] opacity-50 text-right shrink-0 tabular-nums">{y % 5 === 0 ? y : ''}</span>
              <div className="flex-1 grid gap-[1px] sm:gap-[2px]" style={{ gridTemplateColumns: 'repeat(52, minmax(0, 1fr))' }}>
                {Array.from({ length: 52 }, (_, w) => cell(y * 52 + w))}
              </div>
            </div>
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
          <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] bg-accent_color_hover" /> Lived</li>
          <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] bg-red-600" /> This week</li>
          <li className="flex items-center gap-2"><span className="w-3 h-3 rounded-[1px] border border-border_color" /> {mode === 'ahead' ? 'Free time ahead' : 'Ahead'}</li>
        </ul>
        {mode === 'ahead' && (
          <Legend items={split.filter(s => s.id !== 'free' && s.years > 0.05).map(s => ({ id: s.id as CategoryId, value: `${s.years.toFixed(1)} yrs` }))} />
        )}
      </section>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="split-h">
        <div className="flex flex-col gap-0.5">
          <h2 id="split-h" className="font-semibold">Where your remaining {yearsLeft.toFixed(1)} years go</h2>
          <p className="text-xs opacity-70">If today’s habits continue. Change your day in <b>My day</b> to see this move.</p>
        </div>
        <ul className="flex flex-col gap-2">
          {[...split].sort((a, b) => b.years - a.years).filter(s => s.years > 0.05).map(s => (
            <li key={s.id} className="flex flex-col gap-0.5">
              <div className="flex justify-between text-sm">
                <span>{nameOf(s.id)}</span>
                <span className="tabular-nums font-medium">{s.years.toFixed(1)} years</span>
              </div>
              <div className="h-2 rounded-full bg-field_hover overflow-hidden">
                <div
                  className={`h-full rounded-full ${s.id === 'free' ? 'bg-accent_color' : ''}`}
                  style={{ width: `${(s.years / Math.max(yearsLeft, 0.01)) * 100}%`, ...(s.id !== 'free' ? { backgroundColor: colorOf(s.id) } : {}) }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
