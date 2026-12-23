// Server-only: the one push notification each accepted announcement gets.
//
// When it is sent:
//  - Normally the day before the start date, by the daily notification run
//    (8 AM India time, see pushNotify.ts).
//  - Right away when a moderator accepts it, if that day has already come:
//    it starts tomorrow, starts today, or has started but not yet ended.
// Only ever one per announcement: `notifiedAt` is claimed before sending.
import prisma from "@/db/db";
import { addDays, formatAnnouncementWhen, todayIST } from "./announcementUtils";
import { sendToFamily } from "./pushNotify";

/** Accepted, not yet notified, still running, and starting tomorrow or earlier. */
const dueWhere = (today: string) => ({
  status: "approved",
  notifiedAt: null,
  startDate: { lte: addDays(today, 1) },
  endDate: { gte: today },
});

const dueSelect = {
  id: true,
  authId: true,
  title: true,
  startDate: true,
  endDate: true,
  startTime: true,
  endTime: true,
} as const;

type DueAnnouncement = {
  id: number;
  authId: number;
  title: string;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
};

function messageFor(a: DueAnnouncement, today: string) {
  const when = a.startDate > today ? "Tomorrow" : a.startDate === today ? "Today" : "Happening now";
  return {
    title: "Family Announcement",
    body: `${when}: ${a.title}\n${formatAnnouncementWhen(a)}`,
    url: "/", // the Calendar, which shows the announcement on its dates
  };
}

/** Claims the announcement's one notification, then sends it to its family. */
async function notify(a: DueAnnouncement, today: string): Promise<number> {
  const { count } = await prisma.announcement.updateMany({
    where: { id: a.id, notifiedAt: null },
    data: { notifiedAt: new Date() },
  });
  if (!count) return 0; // already sent (or being sent) elsewhere

  try {
    const { devicesNotified } = await sendToFamily(a.authId, messageFor(a, today));
    return devicesNotified;
  } catch (err) {
    // Release the claim so the next daily run can try again.
    await prisma.announcement.updateMany({ where: { id: a.id }, data: { notifiedAt: null } }).catch(() => {});
    throw err;
  }
}

/**
 * Sends the announcement's notification now if its day has come (used when a
 * moderator accepts or edits it). Never throws: a failed push must not fail
 * the moderator's action; the daily run picks it up instead.
 */
export async function notifyAnnouncementIfDue(id: number): Promise<void> {
  try {
    const today = todayIST();
    const a = await prisma.announcement.findFirst({ where: { id, ...dueWhere(today) }, select: dueSelect });
    if (a) await notify(a, today);
  } catch (err) {
    console.error(`[push] Announcement ${id} notification failed:`, err);
  }
}

/** The daily run: every accepted announcement whose day-before has come. */
export async function sendDueAnnouncementNotifications(): Promise<{ announcementsNotified: number; devicesNotified: number }> {
  const today = todayIST();
  const due = await prisma.announcement.findMany({ where: dueWhere(today), select: dueSelect });

  let announcementsNotified = 0;
  let devicesNotified = 0;
  for (const a of due) {
    try {
      devicesNotified += await notify(a, today);
      announcementsNotified += 1;
    } catch (err) {
      console.error(`[push] Announcement ${a.id} notification failed:`, err);
    }
  }
  return { announcementsNotified, devicesNotified };
}
