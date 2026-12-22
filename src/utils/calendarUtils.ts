import prisma from "@/db/db";
import { announcementSelect } from "@/utils/announcementUtils";
import { familyNamesFor } from "@/utils/announcementServer";

export interface CalendarMonthlyEvent {
    id: number;
    name: string;
    nickname?: string | null;
    day: number;
    date: string;
    type: 'birthday' | 'deathday';
    hasDate: boolean;
    age: number | string;
}

export async function fetchCalendarData(month: number, year: number, allAuthIds: number[]) {
    // Fetch data from Prisma
    const members = await prisma.member.findMany({
        where: {
            authId: { in: allAuthIds },
            verified: true,
            OR: [
                { birthMonth: month },
                { deathMonth: month }
            ]
        },
        select: {
            id: true,
            name: true,
            nickname: true,
            birthDate: true,
            birthMonth: true,
            birthYear: true,
            deathDate: true,
            deathMonth: true,
            deathYear: true,
        }
    });

    // Compute IST "today" once
    const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const todayDate = today.getDate();

    // Pre-compute week boundaries once (not per event)
    const isCurrentMonth = currentMonth === month && currentYear === year;
    let weekEndDate = 0;
    if (isCurrentMonth) {
        const currentDayOfWeek = today.getDay();
        const weekStartDate = todayDate - (currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1);
        weekEndDate = weekStartDate + 6;
    }

    const categorise = {
        pastEvents: [] as CalendarMonthlyEvent[],
        todayEvents: [] as CalendarMonthlyEvent[],
        tomorrowEvents: [] as CalendarMonthlyEvent[],
        thisWeekEvents: [] as CalendarMonthlyEvent[],
        upcomingEvents: [] as CalendarMonthlyEvent[],
        selectedMonthEvents: [] as CalendarMonthlyEvent[],
        datesList: new Set<number>()
    };

    const calcAge = (eventYear: number | null, refYear: number): number | 'n/a' =>
        eventYear && eventYear < refYear ? refYear - eventYear : 'n/a';

    // Build the ISO string in UTC so it doesn't depend on the server's timezone.
    // Clients must read it back with UTC getters (getUTCDate etc.).
    const makeDate = (y: number | null, m: number, d: number) =>
        new Date(Date.UTC(y || 1600, m - 1, d)).toISOString();

    for (const member of members) {
        if (member.birthMonth === month) {
            const day = member.birthDate || 1;
            categorise.datesList.add(day);

            const event: CalendarMonthlyEvent = {
                id: member.id,
                name: member.name,
                nickname: member.nickname,
                day,
                date: makeDate(member.birthYear, month, day),
                type: 'birthday',
                hasDate: member.birthDate !== null,
                age: calcAge(member.birthYear, currentYear)
            };

            if (isCurrentMonth) {
                categorizeCurrentMonth(event, categorise, todayDate, weekEndDate);
            } else {
                categorise.selectedMonthEvents.push({ ...event, age: calcAge(member.birthYear, year) });
            }
        }

        if (member.deathMonth === month) {
            const day = member.deathDate || 1;
            categorise.datesList.add(day);

            const event: CalendarMonthlyEvent = {
                id: member.id,
                name: member.name,
                nickname: member.nickname,
                day,
                date: makeDate(member.deathYear, month, day),
                type: 'deathday',
                hasDate: member.deathDate !== null,
                age: calcAge(member.deathYear, currentYear)
            };

            if (isCurrentMonth) {
                categorizeCurrentMonth(event, categorise, todayDate, weekEndDate);
            } else {
                categorise.selectedMonthEvents.push({ ...event, age: calcAge(member.deathYear, year) });
            }
        }
    }

    // Sort by day number directly — no Date parsing needed
    const sortAsc = (a: CalendarMonthlyEvent, b: CalendarMonthlyEvent) => a.day - b.day;
    const sortDesc = (a: CalendarMonthlyEvent, b: CalendarMonthlyEvent) => b.day - a.day;
    categorise.pastEvents.sort(sortDesc);
    categorise.todayEvents.sort(sortAsc);
    categorise.tomorrowEvents.sort(sortAsc);
    categorise.thisWeekEvents.sort(sortAsc);
    categorise.upcomingEvents.sort(sortAsc);
    categorise.selectedMonthEvents.sort(sortAsc);

    // IST calendar date this response's "today" bucketing was computed for —
    // lets clients detect a stale (e.g. previous-day) cached response, since
    // the URL alone (month/year) doesn't change across days within a month.
    const todayISODate = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(todayDate).padStart(2, '0')}`;

    return {
        eventDates: { ...categorise },
        datesList: Array.from(categorise.datesList),
        todayISODate,
    };
}

function categorizeCurrentMonth(
    event: CalendarMonthlyEvent,
    categories: {
        pastEvents: CalendarMonthlyEvent[],
        todayEvents: CalendarMonthlyEvent[],
        tomorrowEvents: CalendarMonthlyEvent[],
        thisWeekEvents: CalendarMonthlyEvent[],
        upcomingEvents: CalendarMonthlyEvent[]
    },
    todayDate: number,
    weekEndDate: number
) {
    const day = event.day;
    if (day < todayDate) {
        categories.pastEvents.push(event);
    } else if (day === todayDate) {
        categories.todayEvents.push(event);
    } else if (day === todayDate + 1) {
        categories.tomorrowEvents.push(event);
    } else if (day <= weekEndDate) {
        categories.thisWeekEvents.push(event);
    } else {
        categories.upcomingEvents.push(event);
    }
}

/**
 * Accepted announcements that run on any day of the given month, for the
 * logged-in families. Kept apart from the birthday / remembrance buckets so
 * those (and the today popup / sidenav dot built on them) stay as they are.
 * `announcementDays` are the days of the month an announcement covers, and
 * `announcementVersion` changes whenever one is accepted, edited or removed,
 * so the calendar's version check picks it up.
 */
export async function fetchMonthAnnouncements(month: number, year: number, allAuthIds: number[]) {
    const mm = String(month).padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    const first = `${year}-${mm}-01`;
    const last = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;

    const rows = await prisma.announcement.findMany({
        where: { authId: { in: allAuthIds }, status: "approved", startDate: { lte: last }, endDate: { gte: first } },
        select: { ...announcementSelect, authId: true, updatedAt: true },
        orderBy: [{ startDate: "asc" }, { id: "asc" }],
    });

    // Label each with its family when more than one is logged in.
    const names = allAuthIds.length > 1 && rows.length
        ? await familyNamesFor([...new Set(rows.map(r => r.authId))])
        : new Map<number, string>();

    const days = new Set<number>();
    let latest = 0;
    const announcements = rows.map(({ authId, updatedAt, ...a }) => {
        latest = Math.max(latest, updatedAt.getTime());
        const from = a.startDate < first ? 1 : Number(a.startDate.slice(8, 10));
        const to = a.endDate > last ? lastDay : Number(a.endDate.slice(8, 10));
        for (let d = from; d <= to; d++) days.add(d);
        return { ...a, familyName: names.get(authId) || null };
    });

    return {
        announcements,
        announcementDays: Array.from(days).sort((x, y) => x - y),
        announcementVersion: `${rows.length}:${latest}`,
    };
}
