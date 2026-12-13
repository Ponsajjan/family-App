'use client'

import { useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import BudgetView from "./BudgetView";
import GrowView from "./GrowView";
import DebtView from "./DebtView";
import LearnView from "./LearnView";
import { Disclaimer, type Focus, type Go, type Tab } from "./ui";

const TABS: { id: Tab; label: string }[] = [
  { id: 'budget', label: 'Budget' },
  { id: 'grow', label: 'Grow' },
  { id: 'debt', label: 'Debt' },
  { id: 'learn', label: 'Learn' },
];

export default function MoneyLabPage() {
  const [tab, setTab] = useState<Tab>('budget');
  const [focus, setFocus] = useState<Focus | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const toTop = () => { scroller.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); };

  const go: Go = useMemo(() => ({
    tab: t => { setFocus(null); setTab(t); toTop(); },
    guide: id => { setFocus({ id }); setTab('learn'); },
  }), []);

  return (
    <div className="w-full">
      <Topnav />
      <Container ref={scroller} className="px-3 xl:px-6 py-6 text-text_color">
        <div className="mx-auto w-full max-w-[44rem] flex flex-col gap-5">
          <BackLink href="/apps" label="Apps" className="-mb-3" />
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Money Lab</h1>
            <p className="text-sm opacity-70">See where your money goes, how saving grows, and the quickest way out of debt.</p>
          </header>

          <nav aria-label="Sections" className="grid grid-cols-4 p-1 gap-1 rounded-lg border border-border_color bg-field_color">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => go.tab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-sm rounded-md ${tab === t.id ? 'bg-accent_color_hover text-accent_contrast font-medium' : 'md:hover:bg-field_hover'}`}>
                {t.label}
              </button>
            ))}
          </nav>

          {tab === 'budget' ? <BudgetView go={go} />
            : tab === 'grow' ? <GrowView go={go} />
              : tab === 'debt' ? <DebtView go={go} />
                : <LearnView focus={focus} go={go} />}

          <Disclaimer />
        </div>
      </Container>
    </div>
  );
}
