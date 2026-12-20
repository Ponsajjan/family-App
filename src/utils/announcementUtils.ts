// Shared by the announce page, the moderator review page, the daily popup and
// the announcement API routes. Keep it free of server-only imports.
import { z } from "zod";

export const ANNOUNCEMENT_TYPES = [
  { value: "gathering", label: "Family gathering" },
  { value: "wedding", label: "Wedding / engagement" },
  { value: "celebration", label: "Celebration" },
  { value: "religious", label: "Religious event" },
  { value: "condolence", label: "Condolence / remembrance" },
  { value: "news", label: "Family news" },
  { value: "general", label: "Other" },
] as const;

export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number]["value"];

export const announcementTypeLabel = (value: string) =>
  ANNOUNCEMENT_TYPES.find(t => t.value === value)?.label ?? "Announcement";

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type: string;
  postedBy: string;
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
  type: z.enum(ANNOUNCEMENT_TYPES.map(t => t.value) as [AnnouncementType, ...AnnouncementType[]]),
  content: z.string().trim().min(5, "Add a description").max(2000, "Keep the description under 2000 characters"),
  venue: optionalText(200),
  mapLink: optionalText(500).refine(v => !v || /^https?:\/\/\S+$/i.test(v), "Use a full link starting with https://"),
  startDate: z.string().refine(isRealDate, "Pick a start date"),
  endDate: z.string().refine(isRealDate, "Pick an end date"),
  startTime: optionalText(5).refine(v => !v || TIME_RE.test(v), "Pick a valid time"),
  endTime: optionalText(5).refine(v => !v || TIME_RE.test(v), "Pick a valid time"),
  postedBy: z.string().trim().min(2, "Add your name").max(60, "Keep your name under 60 characters"),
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

const formatDate = (s: string) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

/** e.g. "Sat, 3 Jan 2027, 6:00 pm – 9:00 pm" or "Sat, 3 Jan 2027 – Mon, 5 Jan 2027". */
export function formatAnnouncementWhen(a: Pick<Announcement, "startDate" | "endDate" | "startTime" | "endTime">): string {
  const start = `${formatDate(a.startDate)}${a.startTime ? `, ${formatTime(a.startTime)}` : ""}`;
  if (a.startDate === a.endDate) {
    return a.endTime ? `${start} – ${formatTime(a.endTime)}` : start;
  }
  return `${start} – ${formatDate(a.endDate)}${a.endTime ? `, ${formatTime(a.endTime)}` : ""}`;
}

/** The fields the API returns for an announcement. */
export const announcementSelect = {
  id: true,
  title: true,
  content: true,
  type: true,
  postedBy: true,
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
