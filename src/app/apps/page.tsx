'use client'

import Link from "next/link";
import Topnav from "@/components/Topnav";
import Container from "@/components/Container";
import { BusinessIcon, SudokuIcon } from "@/utils/Icons";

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
];

export default function AppsPage() {
  return (
    <div className="w-full">
      <Topnav>
        <h1 className="font-semibold">Apps</h1>
      </Topnav>
      <Container className="px-3 xl:px-6 py-6 text-text_color">
        <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {APPS.map(app => (
            <li key={app.href}>
              <Link
                href={app.href}
                prefetch={true}
                className="group h-full flex flex-col gap-3 p-4 border border-border_color rounded-lg bg-field_color md:hover:bg-field_hover focus-visible:border-border_active transition-colors"
              >
                <span className="flex items-center gap-3">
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

