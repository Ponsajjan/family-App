'use client'

import Link from "next/link";
import Topnav from "@/components/Topnav";
import Container from "@/components/Container";
import { BiasIcon, BusinessIcon, SplitBillsIcon, SudokuIcon, TimeBudgetIcon, WorkPlannerIcon, PhilosophyIcon, MoneyIcon, MindChartsIcon } from "@/utils/Icons";

type AppCard = {
  name: string;
  description: string;
  href: string;
  icon: React.ReactNode;
};

const APPS: AppCard[] = [
  {
    name: "Business",
    description: "Check if a business idea is worth doing: break-even, profit, ROI and weak spots.",
    href: "/apps/business",
    icon: <BusinessIcon />,
  },
  {
    name: "Sudoku",
    description: "Number puzzle in small (6×6) or large (9×9) size, with four difficulty levels, notes, hints and undo.",
    href: "/apps/sudoku",
    icon: <SudokuIcon />,
  },
  {
    name: "Split Bills",
    description: "Share costs with family or friends. Add who paid for what and see exactly who owes whom.",
    href: "/apps/split",
    icon: <SplitBillsIcon />,
  },
  {
    name: "Bias Lab",
    description: "Explore 230+ cognitive biases and fallacies, try them on yourself in short experiments, and test what you know.",
    href: "/apps/biases",
    icon: <BiasIcon />,
  },
  {
    name: "Time Budget",
    description: "See where your hours go and how much free time you really have, from one day to your whole life in weeks.",
    href: "/apps/time",
    icon: <TimeBudgetIcon />,
  },
  {
    name: "Work Planner",
    description: "Plan and finish tasks with Pomodoro, Eisenhower, Ivy Lee, 1-3-5, Kanban, Kaizen and other proven methods.",
    href: "/apps/planner",
    icon: <WorkPlannerIcon />,
  },
  {
    name: "Philosophy Lab",
    description: "Work through a feeling with ideas from 60+ schools of thought, with a special focus on India, plus practices and journaling prompts for your own notebook.",
    href: "/apps/philosophy",
    icon: <PhilosophyIcon />,
  },
  {
    name: "Money Lab",
    description: "Budget with the 50/30/20 rule, watch a SIP grow, and plan your way out of debt with the avalanche or snowball method.",
    href: "/apps/money",
    icon: <MoneyIcon />,
  },
  {
    name: "Mind Charts",
    description: "Interactive versions of well-known diagrams for emotions, moods, personality and relationships, from the flow chart to the Johari window.",
    href: "/apps/charts",
    icon: <MindChartsIcon />,
  },
];

/** Ways data kept in the browser's local storage can disappear. */
const LOSS_REASONS = [
  'Clearing your browsing history, cookies or site data, or running a phone “cleaner” app.',
  'Using a private or incognito window: everything is deleted when the window closes.',
  'Switching to another browser, phone or computer: each one keeps its own separate copy, and nothing moves across.',
  'Uninstalling the installed app, or resetting or replacing your phone.',
  'Running low on storage: the browser may delete site data to free up space.',
  'On iPhone and iPad (Safari), data can be deleted automatically if you don’t open the site for 7 days. Adding it to your Home Screen avoids this.',
];

function StorageNotice() {
  return (
    <section aria-labelledby="storage-notice" className="mx-auto w-full max-w-[48rem] mb-4 p-3 border border-border_color rounded-lg bg-field_color text-sm">
      <div className="flex gap-2.5">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.25rem" height="1.25rem" fill="none" aria-hidden="true" className="shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(var(--text_color))" strokeWidth="1.6" />
          <path d="M12 11v5.5M12 7.5v.01" fill="none" stroke="rgba(var(--text_color))" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <div className="flex flex-col gap-1">
          <h2 id="storage-notice" className="font-semibold">Your entries are saved only on this device</h2>
          <p className="opacity-80">
            What you enter in these apps is kept in this browser on this device. It is not saved to your account or backed up,
            so it won’t appear on your other devices and it can be lost. Philosophy Lab and Mind Charts don’t save anything.
          </p>
          <details className="group">
            <summary className="cursor-pointer w-fit underline underline-offset-2 opacity-90">How your entries can get lost</summary>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-1 opacity-85">
              {LOSS_REASONS.map(r => <li key={r}>{r}</li>)}
            </ul>
            <p className="mt-2 opacity-85"><span className="font-semibold">Tip:</span> for anything important, keep your own copy too, such as a screenshot or a note.</p>
          </details>
        </div>
      </div>
    </section>
  );
}

export default function AppsPage() {
  return (
    <div className="w-full">
      <Topnav />
      <h1 className="sr-only">Apps</h1>
      <Container className="px-3 xl:px-6 py-6 text-text_color">
        <StorageNotice />
        <ul className="mx-auto w-full max-w-[48rem] grid gap-4 grid-cols-1 sm:grid-cols-2">
          {APPS.map(app => (
            <li key={app.href}>
              <Link
                href={app.href}
                prefetch={true}
                className="group h-full flex flex-col items-center text-center gap-3 p-5 border border-border_color rounded-lg bg-field_color md:hover:bg-field_hover focus-visible:border-border_active transition-colors"
              >
                <span className="flex flex-col items-center gap-2">
                  <span className="flex items-center justify-center h-12 w-12 rounded-md bg-main_background border border-border_color" aria-hidden="true">
                    {app.icon}
                  </span>
                  <span className="text-lg font-semibold">{app.name}</span>
                </span>
                <span className="text-sm opacity-70">{app.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}

