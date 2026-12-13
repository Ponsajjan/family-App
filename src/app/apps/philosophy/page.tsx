'use client'

import { useEffect, useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import { JOURNAL_METHODS, PRACTICES, SCHOOLS } from "@/utils/philosophyData";
import FeelView from "./FeelView";
import PracticesView from "./PracticesView";
import SchoolsView from "./SchoolsView";
import WriteView from "./WriteView";
import type { Focus, Nav, Section } from "./ui";

const TABS: { id: Section; label: string }[] = [
  { id: 'feel', label: 'Feel' },
  { id: 'practices', label: 'Practices' },
  { id: 'schools', label: 'Schools' },
  { id: 'write', label: 'Write' },
];

export default function PhilosophyLabPage() {
  const [tab, setTab] = useState<Section>('feel');
  const [practiceFocus, setPracticeFocus] = useState<Focus | null>(null);
  const [schoolFocus, setSchoolFocus] = useState<Focus | null>(null);
  const [methodFocus, setMethodFocus] = useState<Focus | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // An earlier version kept a journal on the device; the app no longer stores any writing.
  useEffect(() => { try { localStorage.removeItem('philosophy-lab-v1'); } catch { /* storage unavailable */ } }, []);

  const nav: Nav = useMemo(() => ({
    practice: id => { setPracticeFocus({ id }); setTab('practices'); },
    school: id => { setSchoolFocus({ id }); setTab('schools'); },
    method: id => { setMethodFocus({ id }); setTab('write'); },
  }), []);

  const openTab = (s: Section) => {
    setPracticeFocus(null); setSchoolFocus(null); setMethodFocus(null); setTab(s);
    scroller.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 });
  };

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Philosophy Lab</h1>
            <p className="text-sm opacity-70">
              2,500 years of ideas about how to live, put to work on how you feel today.
              {' '}{SCHOOLS.length} schools, {PRACTICES.length} practices and {JOURNAL_METHODS.length} ways to journal, with a special focus on India.
            </p>
          </header>

          <nav aria-label="Sections" className="grid grid-cols-4 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => openTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {tab === 'feel' ? <FeelView nav={nav} />
            : tab === 'practices' ? <PracticesView focus={practiceFocus} nav={nav} />
              : tab === 'schools' ? <SchoolsView focus={schoolFocus} nav={nav} />
                : <WriteView focus={methodFocus} nav={nav} />}

          <p className="text-xs text-center opacity-50 pb-2">Nothing you write or choose here is saved or sent anywhere.</p>
        </div>
      </Container>
    </div>
  );
}
