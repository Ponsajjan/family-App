"use client";

import { Announcement, AppsIcon, BurgerMenuIcon, CalendarIcon, CloseIcon, FamilyProfessionals, Moderator, RelationshipFinderIcon, RelativesIcon, Terms, TimelineIcon, TreeIcon } from "@/utils/Icons";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { useSelector } from "react-redux";
import useSWR from "swr";
import { RootState } from "@/store";
import { todayIST, type Announcement as AnnouncementItem } from "@/utils/announcementUtils";

export default function Sidenav() {
    const [showNav, setShowNav] = useState(false);
    const { anyAccountHasIssues, moderatorStatsFetching } = useSelector((state: RootState) => state.terms);
    const statsFetching = moderatorStatsFetching > 0;
    // Current announcements for the logged-in families, read from the cache
    // only: AnnouncementPopup fetches this list on load and when the app comes
    // back to the foreground, and the Announce page keeps it fresh. (A null
    // fetcher would fall back to the global one, so revalidation is off instead.)
    const { data: announcements } = useSWR<{ data: AnnouncementItem[] }>("/api/announcements", {
        revalidateOnMount: false,
        revalidateIfStale: false,
        revalidateOnFocus: false,
        revalidateOnReconnect: false,
    });
    const hasCurrentAnnouncements = (announcements?.data?.length ?? 0) > 0;

    // Today's birthdays and remembrances: this month's calendar data, under the
    // same key the Calendar page uses (so it is fetched once and shared). Only
    // counts if it was worked out for today, not a month cached since yesterday.
    const today = todayIST();
    const [year, month] = today.split("-").map(Number);
    const { data: calendar } = useSWR<{ eventDates?: { todayEvents?: unknown[] }; todayISODate?: string }>(
        `/api/calendar/${month}/${year}`
    );
    const hasEventToday = calendar?.todayISODate === today && (calendar.eventDates?.todayEvents?.length ?? 0) > 0;

    const closeNav = () => {
        setShowNav(false);
    };

    return (
        <>
            <span className="block xl:hidden fixed top-3 z-[100] m-0 p-0">
                <button
                    onClick={() => setShowNav(prev => !prev)}
                    className="absolute h-6 w-6 top-0 left-2"
                    aria-label={showNav ? "Close navigation menu" : "Open navigation menu"}
                    aria-expanded={showNav}
                    aria-controls="main-sidenav"
                >
                    {showNav ? <CloseIcon /> : <BurgerMenuIcon />}
                </button>
            </span>
            <div
                onClick={() => setShowNav(false)}
                className={`fixed xl:hidden ${showNav ? 'right-0 bg-gray-500/60' : 'left-full delay-500 bg-gray-300/5'} inset-0 z-[120] duration-500 ease-in-out`}
                aria-hidden="true"
            />
            <nav
                id="main-sidenav"
                aria-label="Main navigation"
                className={`${showNav ? 'opacity-100 delay-500 pointer-events-auto' : 'opacity-0 xl:opacity-100 pointer-events-none xl:pointer-events-auto'} transition-all duration-300 ease-in-out xl:block fixed top-14 lg:sticky md:top-0 z-[130] h-[70vh] lg:h-full`}
            >
                <div className="h-12 border-b border-border_color w-full bg-field_color"></div>
                <div className={`flex-col justify-between ${showNav ? 'flex' : 'hidden xl:flex'} absolute xl:static top-0 md:pt-8 xl:pt-0 left-2 md:left-0 bg-field_color md:bg-field_color border border-border_color md:border-y-0 md:border-l-0 w-fit md:w-40 min-h-[calc(100vh-10rem)] md:min-h-screen xl:min-h-[calc(100vh-3rem)] rounded-xl md:rounded-none overflow-hidden`}>
                    <div>
                        <NavLink linkName="Calendar" link="" onClick={closeNav} showDot={hasEventToday} dotLabel="has an event today" />
                        <NavLink linkName="Relatives" link="relatives" onClick={closeNav} />
                        <NavLink linkName="Relations" link="tree" onClick={closeNav} />
                        <NavLink linkName="Kinship" link="relationship" onClick={closeNav} />
                        <NavLink linkName="Timeline" link="timeline" onClick={closeNav} />
                        <NavLink linkName="Add/Edit" link="add_edit" onClick={closeNav} />
                        <NavLink linkName="Announce" link="announce" onClick={closeNav} showDot={hasCurrentAnnouncements} dotLabel="has current announcements" />
                        <NavLink linkName="Apps" link="apps" onClick={closeNav} />
                        <NavLink linkName="Moderator" link="moderator" onClick={closeNav} showDot={anyAccountHasIssues || statsFetching} dotPulsing={statsFetching} dotLabel={statsFetching ? "checking pending items" : "has pending items"} />
                        <span className="border-t border-border_color pt-2 mt-6 block mx-4" aria-hidden="true"></span>
                        <NavLink linkName="Terms" link="terms" onClick={closeNav} />
                    </div>
                </div>
            </nav>
        </>
    );
}

export function NavLink({ link, linkName, onClick, showDot, dotPulsing, dotLabel }: { link: string, linkName: string, onClick: () => void, showDot?: boolean, dotPulsing?: boolean, dotLabel?: string }) {
    const pathName = usePathname();
    const href = `/${link}`.replace("//", "/");
    const isActive = pathName.split('/')[1] === link;

    return (
        <Link
            href={href}
            onClick={onClick}
            prefetch={true}
            aria-current={isActive ? "page" : undefined}
            className={`group py-2 px-4 w-full flex gap-3 items-end justify-start text-start hover:bg-accent_color_hover/75 hover:text-accent_contrast focus-visible:bg-field_hover relative ${isActive ? "bg-accent_color_hover text-accent_contrast" : "bg-transparent text-text_color"}`}
        >
            <span className={`group-hover:invert relative ${isActive ? "invert" : " "}`} aria-hidden="true">
                {linkName === 'Calendar' && <CalendarIcon />}
                {linkName === 'Relatives' && <RelativesIcon />}
                {linkName === 'Relations' && <TreeIcon />}
                {linkName === 'Timeline' && <TimelineIcon />}
                {linkName === 'Kinship' && <RelationshipFinderIcon />}
                {linkName === 'Add/Edit' && <FamilyProfessionals />}
                {linkName === 'Announce' && <Announcement />}
                {linkName === 'Apps' && <AppsIcon />}
                {linkName === 'Moderator' && <Moderator />}
                {linkName === 'Terms' && <Terms />}
                {showDot && (
                    <span
                        className={`absolute bottom-0.5 -right-0.5 flex h-2.5 w-2.5 border rounded-full ${dotPulsing ? 'animate-[pulse_2.5s_cubic-bezier(0.4,0,0.6,1)_infinite]' : ''}`}
                    >
                        <span className="absolute inline-flex h-full w-full rounded-full bg-black"></span>
                    </span>
                )}
            </span>
            <span>{linkName}</span>
            {/* The dot sits in the aria-hidden icon, so say it in the link's name. */}
            {showDot && dotLabel && <span className="sr-only">, {dotLabel}</span>}
        </Link>
    );
}
