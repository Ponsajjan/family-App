'use client'

import { useState } from "react";
import {
  CYCLE_MIN, FALL_ASLEEP_MIN, ageOn, bedtimesFor, clockToMinutes, formatHours, inr,
  minutesToClock, realWage, wakeTimesFor, weekFree, type Profile,
} from "@/utils/timeUtils";
import DropdownSelect from "@/components/DropdownSelect";
import Switch from "@/components/SlideSwitch";
import { card, field } from "./ui";

export default function Tools({ profile }: { profile: Profile }) {
  return (
    <>
      <SleepCycles />
      <RealWage profile={profile} />
      <Mastery profile={profile} />
      <MomentsLeft profile={profile} />
    </>
  );
}

function ToolCard({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={`${card} flex flex-col gap-3`}>
      <div className="flex flex-col gap-0.5">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs opacity-70 leading-relaxed">{intro}</p>
      </div>
      {children}
    </section>
  );
}

const num = (v: string) => { const n = Number(v.replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

function NumberField({ label, value, onChange, suffix }: { label: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <span className="flex items-center border border-border_color rounded-md bg-field_color focus-within:border-border_active">
        <input type="number" inputMode="decimal" min={0} value={value} onChange={e => onChange(e.target.value)} className="w-full p-2 bg-transparent outline-none text-sm" />
        {suffix && <span className="pr-2 text-xs opacity-60 whitespace-nowrap">{suffix}</span>}
      </span>
    </label>
  );
}

// ---------- Sleep cycles ----------

function SleepCycles() {
  const [mode, setMode] = useState<'wake' | 'bed'>('wake');
  const [time, setTime] = useState(mode === 'wake' ? '06:30' : '22:30');
  const m = clockToMinutes(time);
  const rows = m === null ? [] : mode === 'wake' ? bedtimesFor(m) : wakeTimesFor(m);
  return (
    <ToolCard
      title="Sleep-cycle planner"
      intro={<>Sleep runs in cycles of about {CYCLE_MIN} minutes. Waking at the end of a cycle, not in the middle of one, usually feels easier. This assumes you take about {FALL_ASLEEP_MIN} minutes to fall asleep; everyone is a little different.</>}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Switch label="Plan from" value={mode} onChange={v => { setMode(v); setTime(v === 'wake' ? '06:30' : '22:30'); }}
          options={[{ id: 'wake', label: 'I wake at' }, { id: 'bed', label: 'I sleep at' }]} />
        <input type="time" value={time} onChange={e => setTime(e.target.value)} aria-label={mode === 'wake' ? 'Wake-up time' : 'Bedtime'} className={`${field} w-36`} />
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {rows.map(r => (
          <li key={r.cycles} className={`flex flex-col items-center gap-0.5 p-3 rounded-md border ${r.cycles >= 5 ? 'border-border_active' : 'border-border_color'} bg-main_background`}>
            <span className="text-lg font-semibold tabular-nums">{minutesToClock(r.at)}</span>
            <span className="text-xs opacity-70">{mode === 'wake' ? 'go to bed' : 'wake up'} · {r.cycles} cycles ({formatHours(r.cycles * 1.5)})</span>
          </li>
        ))}
      </ul>
      <p className="text-xs opacity-60">Most adults need 7–9 hours, which is 5 or 6 cycles.</p>
    </ToolCard>
  );
}

// ---------- Real hourly wage ----------

function RealWage({ profile }: { profile: Profile }) {
  const days = profile.workDays;
  const [pay, setPay] = useState('40000');
  const [work, setWork] = useState(String(profile.weekday.work * days));
  const [travel, setTravel] = useState(String(profile.weekday.travel * days));
  const [extra, setExtra] = useState('3');
  const [costs, setCosts] = useState('4000');
  const r = realWage({ pay: num(pay), workHoursWeek: num(work), travelHoursWeek: num(travel), extraHoursWeek: num(extra), jobCostsMonth: num(costs) });
  const drop = r.official > 0 ? Math.round((1 - r.real / r.official) * 100) : 0;
  return (
    <ToolCard
      title="Your real hourly wage"
      intro={<>From the book <i>Your Money or Your Life</i>. Your job costs more than its official hours: the commute, getting ready, recovering after work, and money spent only because you work (travel, meals out, work clothes). This shows what an hour of your life really earns.</>}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField label="Take-home pay" value={pay} onChange={setPay} suffix="₹ / month" />
        <NumberField label="Job costs" value={costs} onChange={setCosts} suffix="₹ / month" />
        <NumberField label="Working hours" value={work} onChange={setWork} suffix="h / week" />
        <NumberField label="Commute" value={travel} onChange={setTravel} suffix="h / week" />
        <NumberField label="Other job time (getting ready, unwinding, work calls)" value={extra} onChange={setExtra} suffix="h / week" />
      </div>
      <p className="text-xs opacity-60 -mt-1">Working hours and commute start from your work day in <b>My day</b>.</p>
      <div className="grid gap-2 grid-cols-2">
        <div className="flex flex-col p-3 rounded-md border border-border_color bg-main_background">
          <span className="text-xs opacity-70">On paper</span>
          <span className="text-xl font-semibold tabular-nums">{inr(r.official)}<span className="text-xs font-normal opacity-60"> / hour</span></span>
        </div>
        <div className="flex flex-col p-3 rounded-md border-2 border-border_active bg-main_background">
          <span className="text-xs opacity-70">Real</span>
          <span className="text-xl font-semibold tabular-nums">{inr(r.real)}<span className="text-xs font-normal opacity-60"> / hour</span></span>
        </div>
      </div>
      {r.official > 0 && r.real > 0 && (
        <p className="text-sm leading-relaxed">
          Your job really takes <b>{Math.round(r.allHours)} hours a month</b>, not {Math.round(r.officialHours)}, so each hour earns
          {drop > 0 ? <> <b>{drop}% less</b> than it seems</> : ' what it seems'}. Use the real figure when deciding if something is
          worth it: a {inr(r.real * 10)} purchase costs you about <b>10 hours of your life</b>.
        </p>
      )}
    </ToolCard>
  );
}

// ---------- 10,000 hours ----------

function Mastery({ profile }: { profile: Profile }) {
  const [skill, setSkill] = useState('Guitar');
  const [done, setDone] = useState('200');
  const [mins, setMins] = useState('45');
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const goal = 10000;
  const perWeek = (num(mins) / 60) * daysPerWeek;
  const left = Math.max(0, goal - num(done));
  const years = perWeek > 0 ? left / (perWeek * 52) : Infinity;
  const pct = Math.min(100, (num(done) / goal) * 100);
  const freeWeek = weekFree(profile);
  const ofFree = freeWeek > 0 ? Math.round((perWeek / freeWeek) * 100) : null;
  const finish = Number.isFinite(years) ? new Date().getFullYear() + Math.ceil(years) : null;
  return (
    <ToolCard
      title="Road to mastery (10,000 hours)"
      intro={<>A popular rule of thumb, made famous by Malcolm Gladwell from Anders Ericsson’s research: real expertise takes around 10,000 hours of focused practice. It’s a rough guide, not a law, but it shows how daily minutes turn into years.</>}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">Skill<input value={skill} maxLength={40} onChange={e => setSkill(e.target.value)} className={field} /></label>
        <NumberField label="Hours practised so far" value={done} onChange={setDone} suffix="hours" />
        <NumberField label="Practice per session" value={mins} onChange={setMins} suffix="minutes" />
        <label className="flex flex-col gap-1 text-sm">
          Sessions per week
          <DropdownSelect value={daysPerWeek} onChange={e => setDaysPerWeek(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map(n => <option key={n} value={n}>{n}</option>)}
          </DropdownSelect>
        </label>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-xs"><span>{Math.round(num(done)).toLocaleString('en-IN')} of 10,000 hours</span><span className="tabular-nums">{pct.toFixed(1)}%</span></div>
        <div className="h-2 rounded-full bg-field_hover overflow-hidden"><div className="h-full rounded-full bg-accent_color" style={{ width: `${pct}%` }} /></div>
      </div>
      <p className="text-sm leading-relaxed">
        {left === 0 ? <>You’ve already put in 10,000 hours of {skill || 'practice'}. Impressive.</>
          : perWeek === 0 ? 'Add some practice time to see your timeline.'
            : <>At {formatHours(perWeek)} a week you’ll reach 10,000 hours of {skill || 'practice'} in about <b>{years.toFixed(1)} years</b>{finish ? <> (around <b>{finish}</b>)</> : null}.
              {ofFree !== null && <> That uses <b>{ofFree}%</b> of the free time in your week.</>}</>}
      </p>
    </ToolCard>
  );
}

// ---------- Moments left ----------

function MomentsLeft({ profile }: { profile: Profile }) {
  const age = ageOn(profile.birthDate);
  const [parentAge, setParentAge] = useState('60');
  const [visits, setVisits] = useState('6');
  const [books, setBooks] = useState('6');
  if (age === null) {
    return (
      <ToolCard title="Moments left" intro="Counting the things you still get to do makes time feel more real.">
        <p className="text-sm opacity-70">Add your date of birth in <b>My life</b> to see this.</p>
      </ToolCard>
    );
  }
  const yearsLeft = Math.max(0, profile.lifeExpectancy - age);
  const withParent = Math.max(0, Math.min(yearsLeft, profile.lifeExpectancy - num(parentAge)));
  const items = [
    { n: Math.floor(yearsLeft * 52), label: 'weekends' },
    { n: Math.floor(yearsLeft), label: 'Diwalis, birthdays and New Years each' },
    { n: Math.floor(yearsLeft * 12.37), label: 'full moons' },
    { n: Math.floor(withParent * num(visits)), label: `visits with a parent who is ${num(parentAge) || '…'} (at ${num(visits)} a year)` },
    { n: Math.floor(yearsLeft * num(books)), label: `books (at ${num(books)} a year)` },
    { n: Math.floor(yearsLeft * 365.25 * 3), label: 'meals (at 3 a day)' },
  ];
  return (
    <ToolCard
      title="Moments left"
      intro={<>Based on your age and expected lifespan ({profile.lifeExpectancy} years). The parent estimate uses the same lifespan for them, so treat it as a reminder, not a forecast.</>}
    >
      <div className="grid gap-3 grid-cols-3">
        <NumberField label="Parent’s age" value={parentAge} onChange={setParentAge} />
        <NumberField label="Visits a year" value={visits} onChange={setVisits} />
        <NumberField label="Books a year" value={books} onChange={setBooks} />
      </div>
      <ul className="grid gap-2 grid-cols-2 sm:grid-cols-3">
        {items.map(it => (
          <li key={it.label} className="flex flex-col p-3 rounded-md border border-border_color bg-main_background">
            <span className="text-xl font-semibold tabular-nums">{it.n.toLocaleString('en-IN')}</span>
            <span className="text-xs opacity-70">{it.label}</span>
          </li>
        ))}
      </ul>
    </ToolCard>
  );
}

