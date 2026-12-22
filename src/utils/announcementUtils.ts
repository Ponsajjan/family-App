// Shared by the announce page, the moderator review page, the daily popup and
// the announcement API routes. Keep it free of server-only imports.
import { z } from "zod";

export interface Announcement {
  id: number;
  title: string;
  content: string;
  postedBy: string;
  /** The posting member; null for older announcements, or if the member was deleted. */
  postedById: number | null;
  venue: string | null;
  mapLink: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  contactName: string | null;
  contactPhone: string | null;
  status: "pending" | "approved";
  createdAt: string;
  approvedAt: string | null;
  /** Set by GET /api/announcements when the device is in more than one family. */
  familyName?: string | null;
}

/** The furthest ahead an announcement may end, counted from today. */
export const MAX_DAYS_AHEAD = 365;

/** Today's date in India time as "YYYY-MM-DD" (the app's calendar runs on IST). */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isRealDate = (s: string) => {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).optional().or(z.literal(""))
    .transform(v => (v ? v : null));

export const announcementInputSchema = z.object({
  title: z.string().trim().min(3, "Add a heading of at least 3 characters").max(100, "Keep the heading under 100 characters"),
  content: z.string().trim().min(5, "Add a description").max(2000, "Keep the description under 2000 characters"),
  venue: optionalText(200),
  mapLink: optionalText(500).refine(v => !v || /^https?:\/\/\S+$/i.test(v), "Use a full link starting with https://"),
  startDate: z.string().refine(isRealDate, "Pick a start date"),
  endDate: z.string().refine(isRealDate, "Pick an end date"),
  startTime: optionalText(5).refine(v => !v || TIME_RE.test(v), "Pick a valid time"),
  endTime: optionalText(5).refine(v => !v || TIME_RE.test(v), "Pick a valid time"),
  // The server looks the member up in the family and stores their name.
  postedById: z.number({ required_error: "Choose who is posting", invalid_type_error: "Choose who is posting" }).int().positive("Choose who is posting"),
  contactName: optionalText(60),
  contactPhone: optionalText(20).refine(v => !v || /^[+()\-\s\d]{6,20}$/.test(v), "Use digits, spaces, + or -"),
}).superRefine((v, ctx) => {
  const today = todayIST();
  if (v.endDate < today) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date has already passed" });
  }
  if (v.endDate < v.startDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date must be on or after the start date" });
  }
  if (v.endDate > addDays(today, MAX_DAYS_AHEAD)) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date can be at most a year from today" });
  }
  if (v.startDate === v.endDate && v.startTime && v.endTime && v.endTime <= v.startTime) {
    ctx.addIssue({ code: "custom", path: ["endTime"], message: "The end time must be after the start time" });
  }
});

export type AnnouncementInput = z.input<typeof announcementInputSchema>;

/** Field name -> first error message, for showing beside each input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** "26 Dec", with the year only when it isn't this year (IST): "3 Jan 2027". */
const formatDate = (s: string) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(s.slice(0, 4) !== todayIST().slice(0, 4) ? { year: "numeric" as const } : {}),
  });

const formatTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

/**
 * e.g. "26 Dec - 30 Dec (8:00 am - 12:00 pm)", "26 Dec (6:00 pm)" or
 * "26 Dec - 30 Dec": the dates, then the times in brackets when given.
 */
export function formatAnnouncementWhen(a: Pick<Announcement, "startDate" | "endDate" | "startTime" | "endTime">): string {
  const dates = a.startDate === a.endDate
    ? formatDate(a.startDate)
    : `${formatDate(a.startDate)} - ${formatDate(a.endDate)}`;
  const times = a.startTime && a.endTime
    ? `${formatTime(a.startTime)} - ${formatTime(a.endTime)}`
    : a.startTime ? formatTime(a.startTime)
      : a.endTime ? `until ${formatTime(a.endTime)}` : "";
  return times ? `${dates} (${times})` : dates;
}

/** The fields the API returns for an announcement. */
export const announcementSelect = {
  id: true,
  title: true,
  content: true,
  postedBy: true,
  postedById: true,
  venue: true,
  mapLink: true,
  startDate: true,
  endDate: true,
  startTime: true,
  endTime: true,
  contactName: true,
  contactPhone: true,
  status: true,
  createdAt: true,
  approvedAt: true,
} as const;

// ---- Edit keys kept on this device (browser only) ----
// id -> secret edit key, returned when this device posted the announcement.
// Holding the key is what makes an announcement "yours" to edit.
const MY_KEYS_STORAGE = 'myAnnouncementKeys';

export function readMyAnnouncementKeys(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(MY_KEYS_STORAGE) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMyAnnouncementKeys(keys: Record<string, string>) {
  try {
    localStorage.setItem(MY_KEYS_STORAGE, JSON.stringify(keys));
  } catch {
    // Storage full or blocked: the announcement just can't be edited from here.
  }
}

export function saveMyAnnouncementKey(id: number, key: string) {
  writeMyAnnouncementKeys({ ...readMyAnnouncementKeys(), [String(id)]: key });
}

/** Drop keys for announcements that have ended or been removed. */
export function keepMyAnnouncementKeys(liveIds: number[]) {
  const keys = readMyAnnouncementKeys();
  const live = new Set(liveIds.map(String));
  const kept = Object.fromEntries(Object.entries(keys).filter(([id]) => live.has(id)));
  if (Object.keys(kept).length !== Object.keys(keys).length) writeMyAnnouncementKeys(kept);
}

/** When an announcement was posted, in India time, e.g. "Posted 20 Dec 2026, 9:30 pm". */
export const formatPostedAt = (iso: string) => stamp("Posted", iso);

/** When a moderator accepted it, e.g. "Published 21 Dec 2026, 1:05 pm". */
export const formatPublishedAt = (iso: string) => stamp("Published", iso);

function stamp(label: string, iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${label} ` + d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
