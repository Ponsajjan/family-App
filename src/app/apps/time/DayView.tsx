'use client'

import { useState } from "react";
import {
  CATEGORIES, formatHours, formatSpan, freeHours, sumHours, toBoxes, weekFree, weekTotals,
  type Hours, type Profile,
} from "@/utils/timeUtils";
import DropdownSelect from "@/components/DropdownSelect";
import Switch from "@/components/SlideSwitch";
import { BoxGrid, HourStepper, Legend, Stat, card } from "./ui";

type DayKind = 'weekday' | 'weekend';
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function DayView({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const [kind, setKind] = useState<DayKind>('weekday');
  const hours = profile[kind];
  const booked = sumHours(hours);
  const over = booked - 24;
  const free = freeHours(hours);
  const setHour = (id: keyof Hours, v: number) => onChange({ ...profile, [kind]: { ...hours, [id]: v } });

  const wk = weekTotals(profile);
  const wkFree = weekFree(profile);
  const awakeWeek = 168 - wk.sleep;
  const freeShareAwake = awakeWeek > 0 ? Math.round((wkFree / awakeWeek) * 100) : 0;
  // What 30 minutes less passive screen time a day is worth over a year.
  const reclaimPerYear = Math.min(0.5, profile.weekday.screen, profile.weekend.screen) * 365;

  return (
    <>
      <section className={`${card} flex flex-col gap-4`} aria-labelledby="day-h">
        <div className="flex items-center justify-between gap-3">
          <h2 id="day-h" className="font-semibold">A typical day</h2>
          <Switch label="Which day" value={kind} onChange={setKind}
            options={[{ id: 'weekday', label: 'Work day' }, { id: 'weekend', label: 'Day off' }]} />
        </div>
        <ul className="flex flex-col divide-y divide-border_color">
          {CATEGORIES.map(c => (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <span className="w-3 h-3 rounded-[2px] shrink-0" style={{ backgroundColor: c.color }} aria-hidden="true" />
              <span className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-medium">{c.name}</span>
                <span className="text-xs opacity-60 truncate">{c.hint}</span>
              </span>
              <HourStepper label={c.name} value={hours[c.id]} onChange={v => setHour(c.id, v)} />
            </li>
          ))}
        </ul>
        <p className={`text-sm p-3 rounded-md border ${over > 0 ? 'border-red-600 text-red-600' : 'border-border_color'}`} role="status">
          {over > 0
            ? <>This day adds up to {formatHours(booked)}, which is {formatHours(over)} more than 24 hours. Take some time off something.</>
            : <>Planned: <b>{formatHours(booked)}</b> · Free: <b>{formatHours(free)}</b></>}
        </p>
      </section>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="boxes-h">
        <div className="flex flex-col gap-0.5">
          <h2 id="boxes-h" className="font-semibold">Your {kind === 'weekday' ? 'work day' : 'day off'} in 96 boxes</h2>
          <p className="text-xs opacity-70">Each box is 15 minutes. Empty boxes are your free time.</p>
        </div>
        <div className="sm:hidden">
          <BoxGrid boxes={toBoxes(hours, 96)} columns={12} minutesPerBox={15} label={`Day in 15-minute boxes, ${formatHours(free)} free`} />
        </div>
        <div className="hidden sm:block">
          <BoxGrid boxes={toBoxes(hours, 96)} columns={24} minutesPerBox={15} label={`Day in 15-minute boxes, ${formatHours(free)} free`} />
        </div>
        <Legend items={[
          ...CATEGORIES.filter(c => hours[c.id] > 0).map(c => ({ id: c.id, value: formatHours(hours[c.id]) })),
          { id: null, value: formatHours(free) },
        ]} />
      </section>

      <section className={`${card} flex flex-col gap-3`} aria-labelledby="week-h">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 id="week-h" className="font-semibold">Your week</h2>
            <p className="text-xs opacity-70">One box per hour, rounded to the nearest hour.</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="opacity-80">Work days</span>
            <DropdownSelect
              wrapperClassName="w-20"
              value={profile.workDays}
              onChange={e => onChange({ ...profile, workDays: Number(e.target.value) })}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7].map(n => <option key={n} value={n}>{n}</option>)}
            </DropdownSelect>
          </label>
        </div>
        <div className="flex flex-col gap-[3px]">
          {DAY_NAMES.map((d, i) => {
            const h = i < profile.workDays ? profile.weekday : profile.weekend;
            return (
              <div key={d} className="flex items-center gap-2">
                <span className="w-8 text-xs opacity-60 shrink-0">{d}</span>
                <div className="flex-1">
                  <BoxGrid boxes={toBoxes(h, 24)} columns={24} minutesPerBox={60} gap="gap-[1px] sm:gap-[2px]"
                    label={`${d}: ${formatHours(freeHours(h))} free`} />
                </div>
              </div>
            );
          })}
        </div>
        <Legend items={[
          ...CATEGORIES.filter(c => wk[c.id] > 0).map(c => ({ id: c.id, value: `${formatHours(wk[c.id])} / week` })),
          { id: null, value: `${formatHours(wkFree)} / week` },
        ]} />
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Free each week" value={formatHours(wkFree)} sub={`${freeShareAwake}% of your waking hours`} />
        <Stat label="Free each year" value={formatSpan(wkFree * 52)} sub="of time that’s truly yours" />
        <Stat label="Sleep each week" value={formatHours(wk.sleep)} sub={`about ${formatHours(wk.sleep / 7)} a night`} />
      </div>

      {reclaimPerYear > 0 && (
        <p className={`${card} text-sm leading-relaxed`}>
          <b>Small changes add up.</b> Cutting just {formatHours(Math.min(0.5, profile.weekday.screen, profile.weekend.screen))} of
          passive screen time a day gives you back <b>{formatHours(reclaimPerYear)}</b> a year. That’s
          about <b>{Math.round(reclaimPerYear / 8)} full working days</b> for something you actually care about.
        </p>
      )}
    </>
  );
}
