'use client'

import { useEffect, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import { CATEGORIES, DEFAULT_PROFILE, type Hours, type Profile } from "@/utils/timeUtils";
import DayView from "./DayView";
import LifeView from "./LifeView";
import Tools from "./Tools";

const STORAGE_KEY = 'time-budget-v1';

type Tab = 'day' | 'life' | 'tools';
const TABS: { id: Tab; label: string }[] = [
  { id: 'day', label: 'My day' },
  { id: 'life', label: 'My life' },
  { id: 'tools', label: 'Tools' },
];

/** Read the saved profile, falling back to defaults for anything missing or invalid. */
function loadProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!p || typeof p !== 'object') return DEFAULT_PROFILE;
    const hours = (h: unknown, d: Hours): Hours => {
      const out = { ...d };
      if (h && typeof h === 'object') {
        for (const c of CATEGORIES) {
          const v = (h as Record<string, unknown>)[c.id];
          if (typeof v === 'number' && v >= 0 && v <= 24) out[c.id] = v;
        }
      }
      return out;
    };
    const n = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
    return {
      weekday: hours(p.weekday, DEFAULT_PROFILE.weekday),
      weekend: hours(p.weekend, DEFAULT_PROFILE.weekend),
      workDays: n(p.workDays, DEFAULT_PROFILE.workDays, 0, 7),
      birthDate: typeof p.birthDate === 'string' ? p.birthDate : '',
      lifeExpectancy: Math.round(n(p.lifeExpectancy, DEFAULT_PROFILE.lifeExpectancy, 1, 120)),
      retireAge: n(p.retireAge, DEFAULT_PROFILE.retireAge, 1, 120),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function TimeBudgetPage() {
  const [tab, setTab] = useState<Tab>('day');
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => { setProfile(loadProfile()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); }, [profile, loaded]);

  return (
    <div className="w-full">
      <Topnav />
      <Container className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Time Budget</h1>
            <p className="text-sm opacity-70">
              See where your hours really go, how much free time you have, and what your habits add up to over a lifetime.
            </p>
          </header>
          <nav aria-label="Sections" className="grid grid-cols-3 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {!loaded ? (
            <p className="text-center opacity-70">Loading…</p>
          ) : tab === 'day' ? (
            <DayView profile={profile} onChange={setProfile} />
          ) : tab === 'life' ? (
            <LifeView profile={profile} onChange={setProfile} />
          ) : (
            <Tools profile={profile} />
          )}

          {loaded && (
            <p className="text-xs text-center opacity-50 pb-2">
              Saved only on this device.{' '}
              <button type="button" className="underline" onClick={() => {
                if (window.confirm('Reset all your hours and details to the starting values?')) setProfile(DEFAULT_PROFILE);
              }}>Reset</button>
            </p>
          )}
        </div>
      </Container>
    </div>
  );
}
