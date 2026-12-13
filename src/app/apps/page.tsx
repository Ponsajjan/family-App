'use client'

import Link from "next/link";
import Topnav from "@/components/Topnav";
import Container from "@/components/Container";
import { BiasIcon, BusinessIcon, SplitBillsIcon, SudokuIcon, TimeBudgetIcon, WorkPlannerIcon, PhilosophyIcon, MoneyIcon } from "@/utils/Icons";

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
];

export default function AppsPage() {
  return (
    <div className="w-full">
      <Topnav />
      <h1 className="sr-only">Apps</h1>
      <Container className="px-3 xl:px-6 py-6 text-text_color">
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

