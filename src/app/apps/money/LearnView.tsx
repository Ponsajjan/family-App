import { useEffect, useState } from "react";
import { GUIDE, GUIDE_SECTIONS, type GuideSection, type ToolLink } from "@/utils/moneyGuide";
import { card, type Focus, type Go } from "./ui";

const TOOL_LABEL: Record<ToolLink, string> = { budget: 'Budget', grow: 'Grow', debt: 'Debt' };

/** A sensible order for most people; each step links to where it is explained. */
const STEPS: { text: string; guide: string }[] = [
  { text: 'Know where your money goes: make a budget.', guide: 'zero-based' },
  { text: 'Save a starter emergency fund of one month’s essentials.', guide: 'emergency-fund' },
  { text: 'Get health insurance, and term insurance if anyone depends on you.', guide: 'health-insurance' },
  { text: 'Stop new debt and pay off anything costly (credit cards, personal loans).', guide: 'avalanche' },
  { text: 'Build the emergency fund to 3–6 months.', guide: 'emergency-fund' },
  { text: 'Invest regularly for long-term goals with low-cost index funds, PPF, EPF or NPS.', guide: 'sip' },
  { text: 'Raise your SIP with every pay rise and rebalance once a year.', guide: 'step-up' },
  { text: 'Then consider prepaying cheaper loans like a home loan.', guide: 'prepay' },
];

export default function LearnView({ focus, go }: { focus: Focus | null; go: Go }) {
  const [section, setSection] = useState<GuideSection | 'all'>('all');
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    if (!focus) return;
    setSection('all');
    setFlash(focus.id);
    const t1 = setTimeout(() => document.getElementById(`guide-${focus.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    const t2 = setTimeout(() => setFlash(null), 2500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [focus]);

  const sections = GUIDE_SECTIONS.filter(s => section === 'all' || s.id === section);

  return (
    <div className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-2`}>
        <h2 className="font-semibold">A sensible order of steps</h2>
        <p className="text-xs opacity-70">Not a law, but a good default for most people. Tap a step to read more.</p>
        <ol className="flex flex-col gap-1.5 text-sm">
          {STEPS.map((s, i) => (
            <li key={s.text} className="flex gap-2">
              <span className="w-5 h-5 shrink-0 rounded-full border border-border_active text-[0.7rem] flex items-center justify-center tabular-nums">{i + 1}</span>
              <button type="button" className="text-left md:hover:underline" onClick={() => go.guide(s.guide)}>{s.text}</button>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Topic">
        {[{ id: 'all' as const, label: 'All' }, ...GUIDE_SECTIONS].map(s => (
          <button key={s.id} type="button" onClick={() => setSection(s.id)} aria-pressed={section === s.id}
            className={`px-2.5 py-1 text-xs rounded-full border ${section === s.id ? 'bg-accent_color_hover text-accent_contrast border-transparent' : 'border-border_color md:hover:bg-field_hover'}`}>
            {s.label}
          </button>
        ))}
      </div>

      {sections.map(s => (
        <section key={s.id} className="flex flex-col gap-2">
          <div>
            <h2 className="font-semibold">{s.label}</h2>
            <p className="text-xs opacity-70">{s.intro}</p>
          </div>
          <ul className="grid sm:grid-cols-2 gap-2">
            {GUIDE.filter(g => g.section === s.id).map(g => (
              <li key={g.id} id={`guide-${g.id}`}
                className={`${card} !p-3 flex flex-col gap-1.5 text-sm scroll-mt-4 transition-colors ${flash === g.id ? 'border-2 !border-border_active bg-field_hover' : ''}`}>
                <h3 className="font-semibold">{g.name}</h3>
                {g.by && <p className="text-xs opacity-60">{g.by}</p>}
                <p className="leading-relaxed opacity-90">{g.idea}</p>
                {g.how && (
                  <ul className="list-disc pl-5 flex flex-col gap-0.5 opacity-90">
                    {g.how.map(h => <li key={h}>{h}</li>)}
                  </ul>
                )}
                {g.example && <p className="text-xs p-2 rounded-md bg-main_background border border-border_color"><span className="font-medium">Example: </span>{g.example}</p>}
                {g.tool && (
                  <button type="button" className="self-start text-xs underline mt-auto" onClick={() => go.tab(g.tool!)}>
                    Try it in {TOOL_LABEL[g.tool]} →
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
