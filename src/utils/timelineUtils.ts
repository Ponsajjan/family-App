import prisma from "@/db/db";
import { Prisma } from "@prisma/client";

export type TimelineEventType = 'birth' | 'death';
export type TimelineFilter = 'all' | TimelineEventType;
/** Year order: 'desc' = newest year first (default), 'asc' = oldest year first */
export type TimelineOrder = 'asc' | 'desc';

export interface TimelineFilters {
    type: TimelineFilter;
    /** Inclusive year range; null means open-ended */
    yearFrom: number | null;
    yearTo: number | null;
    order: TimelineOrder;
}

export const DEFAULT_TIMELINE_FILTERS: TimelineFilters = { type: 'all', yearFrom: null, yearTo: null, order: 'desc' };

export interface TimelineEvent {
    kind: 'event';
    id: number;
    name: string;
    nickname?: string | null;
    gender: string;
    type: TimelineEventType;
    year: number;
    /** 1-12, or null when only the year is known */
    month: number | null;
    /** 1-31, or null when the day is unknown */
    day: number | null;
    /** Age at death, for death events where both years are known */
    ageAtDeath: number | null;
}

/** A year heading, inserted into the list wherever the year changes */
export interface TimelineYearHeader {
    kind: 'year';
    /** Unique per header so React keys stay distinct, e.g. "year-1985" */
    id: string;
    year: number;
}

export type TimelineItem = TimelineYearHeader | TimelineEvent;

export interface TimelinePage {
    /** Events in display order, with a year header before the first event of each year */
    data: TimelineItem[];
    /** Number of events (headers not included) — used to work out whether more pages exist */
    totalCount: number;
}

// Years before this are treated as invalid input (the forms enforce the same minimum)
const MIN_YEAR = 1600;

interface EventRow {
    id: number;
    name: string;
    nickname: string | null;
    gender: string;
    type: TimelineEventType;
    year: number;
    month: number | null;
    day: number | null;
    birthYear: number | null;
    birthMonth: number | null;
    birthDate: number | null;
    deathYear: number | null;
    deathMonth: number | null;
    deathDate: number | null;
}

function ageAtDeath(m: EventRow): number | null {
    if (!m.birthYear || !m.deathYear || m.deathYear < m.birthYear) return null;
    let age = m.deathYear - m.birthYear;
    // Subtract a year if they died before that year's birthday (only when we know enough to tell)
    if (m.birthMonth && m.deathMonth) {
        const diedBeforeBirthday =
            m.deathMonth < m.birthMonth ||
            (m.deathMonth === m.birthMonth && !!m.birthDate && !!m.deathDate && m.deathDate < m.birthDate);
        if (diedBeforeBirthday) age -= 1;
    }
    return age >= 0 ? age : null;
}

/**
 * The timeline's events as one SQL row source: one row per birth and one per death,
 * for verified members of the given families with a valid year. Births and deaths
 * are UNIONed so ordering and pagination happen in the database across both kinds.
 */
function eventsSource(allAuthIds: number[], filter: TimelineFilter) {
    const maxYear = new Date().getUTCFullYear() + 1;

    const births = Prisma.sql`
        SELECT m."id", m."name", m."nickname", m."gender", 'birth' AS "type",
               m."birthYear" AS "year", m."birthMonth" AS "month",
               CASE WHEN m."birthMonth" IS NOT NULL THEN m."birthDate" END AS "day",
               m."birthYear", m."birthMonth", m."birthDate", m."deathYear", m."deathMonth", m."deathDate"
        FROM "Member" m
        WHERE m."authId" = ANY(${allAuthIds}) AND m."verified" = true
          AND m."birthYear" BETWEEN ${MIN_YEAR} AND ${maxYear}`;

    const deaths = Prisma.sql`
        SELECT m."id", m."name", m."nickname", m."gender", 'death' AS "type",
               m."deathYear" AS "year", m."deathMonth" AS "month",
               CASE WHEN m."deathMonth" IS NOT NULL THEN m."deathDate" END AS "day",
               m."birthYear", m."birthMonth", m."birthDate", m."deathYear", m."deathMonth", m."deathDate"
        FROM "Member" m
        WHERE m."authId" = ANY(${allAuthIds}) AND m."verified" = true AND m."deceased" = true
          AND m."deathYear" BETWEEN ${MIN_YEAR} AND ${maxYear}`;

    if (filter === 'birth') return births;
    if (filter === 'death') return deaths;
    return Prisma.sql`${births} UNION ALL ${deaths}`;
}

/**
 * One page of the family timeline, newest year first by default (oldest first with order 'asc'). Within a year, events are
 * ordered by month and day, with events of unknown month/day at the end of that year.
 */
export async function fetchTimelinePage(
    allAuthIds: number[],
    page: number,
    limit: number,
    filters: TimelineFilters = DEFAULT_TIMELINE_FILTERS
): Promise<TimelinePage> {
    if (!allAuthIds || allAuthIds.length === 0) return { data: [], totalCount: 0 };

    // Event rows for the chosen type, narrowed to the year range when one is set
    const yearConditions = [
        ...(filters.yearFrom !== null ? [Prisma.sql`ev."year" >= ${filters.yearFrom}`] : []),
        ...(filters.yearTo !== null ? [Prisma.sql`ev."year" <= ${filters.yearTo}`] : []),
    ];
    const typed = eventsSource(allAuthIds, filters.type);
    // Whitelisted keyword, never user text. Within a year, events stay in calendar order either way.
    const yearDirection = filters.order === 'asc' ? Prisma.raw('ASC') : Prisma.raw('DESC');
    const source = yearConditions.length > 0
        ? Prisma.sql`SELECT * FROM (${typed}) ev WHERE ${Prisma.join(yearConditions, ' AND ')}`
        : typed;

    // After page 1, also fetch the last event of the previous page so we know which
    // year it ended on, and add a header only if this page starts a new year
    // (the same approach the relatives list uses for its letter headers).
    const baseOffset = (page - 1) * limit;
    const offset = page === 1 ? baseOffset : baseOffset - 1;
    const take = page === 1 ? limit : limit + 1;

    const [rows, totalRows] = await Promise.all([
        prisma.$queryRaw<EventRow[]>`
            SELECT * FROM (${source}) e
            ORDER BY e."year" ${yearDirection}, COALESCE(e."month", 99), COALESCE(e."day", 99), e."name", e."type", e."id"
            LIMIT ${take} OFFSET ${offset}`,
        prisma.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*) AS "count" FROM (${source}) e`,
    ]);
    const totalCount = Number(totalRows[0]?.count ?? 0);

    const previous = page > 1 ? rows.shift() : undefined;
    let previousYear = previous?.year ?? null;

    const data: TimelineItem[] = [];
    for (const r of rows) {
        if (r.year !== previousYear) {
            data.push({ kind: 'year', id: `year-${r.year}`, year: r.year });
            previousYear = r.year;
        }
        data.push({
            kind: 'event',
            id: r.id,
            name: r.name,
            nickname: r.nickname,
            gender: r.gender,
            type: r.type,
            year: r.year,
            month: r.month,
            day: r.day,
            ageAtDeath: r.type === 'death' ? ageAtDeath(r) : null,
        });
    }

    return { data, totalCount };
}

function parseYear(value: string | null): number | null {
    if (!value) return null;
    const year = parseInt(value, 10);
    return Number.isInteger(year) && year >= MIN_YEAR && year <= 9999 ? year : null;
}

/** Reads the timeline filters from the API query string (type, yearFrom, yearTo, order). */
export function parseTimelineFilters(params: URLSearchParams): TimelineFilters {
    const typeParam = params.get("type");
    const type: TimelineFilter = typeParam === 'birth' || typeParam === 'death' ? typeParam : 'all';
    let yearFrom = parseYear(params.get("yearFrom"));
    let yearTo = parseYear(params.get("yearTo"));
    // Accept a reversed range rather than returning nothing
    if (yearFrom !== null && yearTo !== null && yearFrom > yearTo) [yearFrom, yearTo] = [yearTo, yearFrom];
    const order: TimelineOrder = params.get("order") === 'asc' ? 'asc' : 'desc';
    return { type, yearFrom, yearTo, order };
}
