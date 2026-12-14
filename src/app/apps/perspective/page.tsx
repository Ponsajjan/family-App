'use client'

import { useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import MeView from "./MeView";
import LevelsView from "./LevelsView";
import ReadView from "./ReadView";
import ValuesView from "./ValuesView";
import ToolsView from "./ToolsView";
import type { Tab } from "./ui";

const TABS: { id: Tab; label: string }[] = [
  { id: 'me', label: 'Me' },
  { id: 'levels', label: 'Levels' },
  { id: 'read', label: 'Read' },
  { id: 'values', label: 'Values' },
  { id: 'tools', label: 'Tools' },
];

export default function PerspectiveLabPage() {
  const [tab, setTab] = useState<Tab>('me');
  const scroller = useRef<HTMLDivElement>(null);
  const go = (t: Tab) => { setTab(t); scroller.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); };

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Perspective Lab</h1>
            <p className="text-sm opacity-70">Understand how you think, what drives you and how you see reality, then the levels of awareness, values and views of the people around you.</p>
          </header>

          <nav aria-label="Sections" className="grid grid-cols-5 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {tab === 'me' ? <MeView /> : tab === 'levels' ? <LevelsView /> : tab === 'read' ? <ReadView /> : tab === 'values' ? <ValuesView /> : <ToolsView />}

          <p className="text-xs text-center opacity-60">
            For understanding people, not labelling or ranking them. Nothing you enter here is saved or sent anywhere.
          </p>
        </div>
      </Container>
    </div>
  );
}
