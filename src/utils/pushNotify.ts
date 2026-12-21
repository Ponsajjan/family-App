import webpush from "web-push";
import moment from "moment-timezone";
import prisma from "@/db/db";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";

if (vapidPublicKey && vapidPrivateKey) {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

interface TodayEvent {
    name: string;
    type: "birthday" | "deathday";
}

const getCurrentIndiaDate = () =>
    new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

async function getTodayEventsByAuthId(authIds: number[]): Promise<Map<number, TodayEvent[]>> {
    const today = getCurrentIndiaDate();
    const month = today.getMonth() + 1;
    const date = today.getDate();

    const members = await prisma.member.findMany({
        where: {
            authId: { in: authIds },
            verified: true,
            OR: [
                { birthMonth: month, birthDate: date },
                { deathMonth: month, deathDate: date },
            ],
        },
        select: { authId: true, name: true, birthMonth: true, birthDate: true, deathMonth: true, deathDate: true },
    });

    const eventsByAuth = new Map<number, TodayEvent[]>();
    for (const member of members) {
        const events: TodayEvent[] = [];
        if (member.birthMonth === month && member.birthDate === date) {
            events.push({ name: member.name, type: "birthday" });
        }
        if (member.deathMonth === month && member.deathDate === date) {
            events.push({ name: member.name, type: "deathday" });
        }
        const existing = eventsByAuth.get(member.authId) || [];
        eventsByAuth.set(member.authId, [...existing, ...events]);
    }
    return eventsByAuth;
}

const describeEvent = (event: TodayEvent) =>
    `${event.name} (${event.type === "birthday" ? "\u{1F382} Birthday" : "Remembrance \u{1F490}"})`;

// Sends one web push notification per family (Auth) that has a birthday or
// deathday today, to every device that family has subscribed from. Removes
// subscriptions whose login session has expired (expiresAt passed) and those
// the push service reports as gone (404/410 — uninstalled app, revoked
// permission, etc).
export async function sendTodayEventNotifications(): Promise<{ authsNotified: number; devicesNotified: number; subscriptionsRemoved: number }> {
    if (!vapidPublicKey || !vapidPrivateKey) {
        console.error("[push] VAPID keys are not configured; skipping notification run.");
        return { authsNotified: 0, devicesNotified: 0, subscriptionsRemoved: 0 };
    }

    // Rows whose login session has expired (the device was never logged out
    // and hasn't opened the app since) are deleted, not sent to. Rows with no
    // expiresAt predate the column and are valid until their next sync.
    const now = new Date();
    const { count: expiredRemoved } = await prisma.pushSubscription.deleteMany({
        where: { expiresAt: { lt: now } },
    });

    const subscriptions = await prisma.pushSubscription.findMany({
        where: { OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
    });
    if (subscriptions.length === 0) {
        return { authsNotified: 0, devicesNotified: 0, subscriptionsRemoved: expiredRemoved };
    }

    const authIds = [...new Set(subscriptions.map(s => s.authId))];
    const eventsByAuth = await getTodayEventsByAuthId(authIds);

    let authsNotified = 0;
    let devicesNotified = 0;
    const deadSubscriptionIds: number[] = [];

    for (const [authId, events] of eventsByAuth) {
        if (events.length === 0) continue;
        authsNotified += 1;

        const title = events.length === 1 ? "Family Calendar Reminder" : "Family Calendar Reminders";
        const body = events.map(describeEvent).join(", ");
        const payload = JSON.stringify({
            title,
            body: `Today: ${body}`,
            url: "/",
        });

        const subsForAuth = subscriptions.filter(s => s.authId === authId);
        await Promise.all(
            subsForAuth.map(async sub => {
                try {
                    await webpush.sendNotification(
                        {
                            endpoint: sub.endpoint,
                            keys: { p256dh: sub.p256dh, auth: sub.authKey },
                        },
                        payload
                    );
                    devicesNotified += 1;
                } catch (err: any) {
                    if (err?.statusCode === 404 || err?.statusCode === 410) {
                        deadSubscriptionIds.push(sub.id);
                    } else {
                        console.error(`[push] Failed to send to subscription ${sub.id}:`, err?.message || err);
                    }
                }
            })
        );
    }

    if (deadSubscriptionIds.length > 0) {
        await prisma.pushSubscription.deleteMany({ where: { id: { in: deadSubscriptionIds } } });
    }

    return { authsNotified, devicesNotified, subscriptionsRemoved: expiredRemoved + deadSubscriptionIds.length };
}

/**
 * Sends one push to every device subscribed for a family (Auth), skipping
 * subscriptions whose login session has expired and deleting those the push
 * service reports as gone. Used for one-off pushes such as announcements.
 */
export async function sendToFamily(
    authId: number,
    payload: { title: string; body: string; url?: string }
): Promise<{ devicesNotified: number; subscriptionsRemoved: number }> {
    if (!vapidPublicKey || !vapidPrivateKey) {
        console.error("[push] VAPID keys are not configured; skipping push.");
        return { devicesNotified: 0, subscriptionsRemoved: 0 };
    }

    const now = new Date();
    const subscriptions = await prisma.pushSubscription.findMany({
        where: { authId, OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
    });

    const body = JSON.stringify(payload);
    let devicesNotified = 0;
    const deadSubscriptionIds: number[] = [];
    await Promise.all(
        subscriptions.map(async sub => {
            try {
                await webpush.sendNotification(
                    { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.authKey } },
                    body
                );
                devicesNotified += 1;
            } catch (err: any) {
                if (err?.statusCode === 404 || err?.statusCode === 410) {
                    deadSubscriptionIds.push(sub.id);
                } else {
                    console.error(`[push] Failed to send to subscription ${sub.id}:`, err?.message || err);
                }
            }
        })
    );

    if (deadSubscriptionIds.length > 0) {
        await prisma.pushSubscription.deleteMany({ where: { id: { in: deadSubscriptionIds } } });
    }
    return { devicesNotified, subscriptionsRemoved: deadSubscriptionIds.length };
}

/**
 * Everything the daily run sends: today's birthdays/remembrances, and
 * announcements that start tomorrow (or have already started but were not
 * yet notified). Used by the in-process scheduler and /api/cron/notifications.
 */
export async function runDailyNotifications() {
    const events = await sendTodayEventNotifications();
    // Imported here, not at the top, as announcementPush imports this file.
    const { sendDueAnnouncementNotifications } = await import("./announcementPush");
    const announcements = await sendDueAnnouncementNotifications();
    return { ...events, announcements };
}

// --- In-process daily scheduler ---------------------------------------
// Only works when the app runs as a standalone, long-lived Node server
// (next.config.mjs `output: "standalone"`, self-hosted). On serverless hosts
// such as Vercel the process is frozen between requests, so this timer never
// fires: there, vercel.json's cron calls GET /api/cron/notifications daily
// instead, and DISABLE_NOTIFICATION_SCHEDULER should be "true". Time defaults to 8:00 AM IST,
// overridable via NOTIFICATION_HOUR / NOTIFICATION_MINUTE. The GET
// /api/cron/notifications route remains available for deployments (e.g.
// multi-instance/serverless) where an external scheduler is preferred.

const NOTIFICATION_HOUR = Number(process.env.NOTIFICATION_HOUR ?? 8);
const NOTIFICATION_MINUTE = Number(process.env.NOTIFICATION_MINUTE ?? 0);

function msUntilNextRun(): number {
    const now = moment.tz("Asia/Kolkata");
    const next = now.clone().set({ hour: NOTIFICATION_HOUR, minute: NOTIFICATION_MINUTE, second: 0, millisecond: 0 });
    if (next.isSameOrBefore(now)) next.add(1, "day");
    return next.diff(now);
}

declare const globalThis: { pushSchedulerStarted?: boolean } & typeof global;

export function startDailyNotificationScheduler() {
    // Deployments that trigger GET /api/cron/notifications from an external
    // scheduler must turn this off, otherwise every event is pushed twice.
    if (process.env.DISABLE_NOTIFICATION_SCHEDULER === "true") {
        console.log("[push] In-process notification scheduler disabled (DISABLE_NOTIFICATION_SCHEDULER=true).");
        return;
    }
    if (globalThis.pushSchedulerStarted) return;
    globalThis.pushSchedulerStarted = true;

    // Recompute the delay before every run instead of sleeping a fixed 24h,
    // so timer drift and long-running sends don't push the run time later
    // each day.
    const scheduleNext = () => {
        const delay = msUntilNextRun();
        setTimeout(runAndReschedule, delay);
        return delay;
    };

    const runAndReschedule = async () => {
        try {
            const result = await runDailyNotifications();
            console.log("[push] Daily notification run:", result);
        } catch (err) {
            console.error("[push] Daily notification run failed:", err);
        }
        scheduleNext();
    };

    const delay = scheduleNext();
    console.log(`[push] Daily notification scheduler started; next run in ${Math.round(delay / 60000)} min.`);
}
