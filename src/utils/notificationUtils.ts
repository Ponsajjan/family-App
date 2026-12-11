import { appFetch } from "./appFetch";

// Converts the VAPID public key (base64url) into the Uint8Array format
// PushManager.subscribe expects as applicationServerKey.
const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
};

// Resolves an active ServiceWorkerRegistration, or null if one never becomes
// ready. Registers /sw.js directly instead of relying on next-pwa's
// auto-registration script, since that script isn't injected at all under
// `next dev --turbopack` (next-pwa's build pipeline only runs for the
// webpack build) — the static /sw.js file is still served either way. Races
// against a timeout so callers never hang forever if a worker genuinely
// never activates.
const getActiveRegistration = async (timeoutMs = 8000): Promise<ServiceWorkerRegistration | null> => {
    if (!("serviceWorker" in navigator)) return null;

    try {
        await navigator.serviceWorker.register("/sw.js");
    } catch (error) {
        console.error("[push] Service worker registration failed:", error);
    }

    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), timeoutMs));
    return Promise.race([navigator.serviceWorker.ready, timeout]);
};

// Server-side sync calls are serialized: each one sends the account-list
// cookie as it is at send time, so letting an older request finish after a
// newer one could re-add an account that was just removed.
let syncChain: Promise<unknown> = Promise.resolve();
const serialized = <T,>(work: () => Promise<T>): Promise<T> => {
    const run = syncChain.then(work, work);
    syncChain = run.catch(() => {});
    return run;
};

// Registers this device's push subscription for every account logged in on
// it; the server also drops rows for accounts no longer logged in. `enable`
// is set only by the toggle being switched on — without it the server only
// updates a device that is already opted in (has rows).
const syncSubscriptionWithServer = (subscription: PushSubscription, enable = false) =>
    serialized(async () => {
        const res = await appFetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...subscription.toJSON(), enable }),
        });
        return res.ok;
    });

// Deletes every row for this device endpoint (all accounts).
const removeEndpointFromServer = (endpoint: string) =>
    serialized(async () => {
        const res = await appFetch("/api/notifications/unsubscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint }),
        });
        return res.ok;
    });

// Notification toggle ON: asks for permission if needed, creates this
// device's Web Push subscription and registers it for every logged-in
// account. Safe to call repeatedly.
export const subscribeToPushNotifications = async (): Promise<boolean> => {
    if (typeof window === "undefined") return false;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return false;
    if (Notification.permission === "denied") return false;

    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) return false;

    try {
        let permission: NotificationPermission = Notification.permission;
        if (permission === "default") {
            permission = await Notification.requestPermission();
        }
        if (permission !== "granted") return false;

        const registration = await getActiveRegistration();
        if (!registration) return false;

        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey),
            });
        }

        return await syncSubscriptionWithServer(subscription, true);
    } catch (error) {
        console.error("[push] Failed to subscribe:", error);
        return false;
    }
};

// Re-syncs the server with the accounts currently logged in on this device —
// call after login, account switch, account removal and on app load. Never
// prompts or creates a subscription, and the server ignores it unless the
// device's toggle is on (it already has rows), so a device whose toggle is
// off or that has logged out stays off until the toggle is switched on.
export const syncPushNotificationsForLoggedInAccounts = async (): Promise<void> => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager?.getSubscription();
        if (!subscription) return;
        await syncSubscriptionWithServer(subscription);
    } catch (error) {
        console.error("[push] Failed to sync subscription:", error);
    }
};

// Notification toggle OFF: removes this device's rows for every account from
// the database, then unsubscribes the browser. The server delete must succeed
// first — returns false (toggle stays on, user can retry) if it doesn't, so
// rows are never left behind with no way to remove them.
export const unsubscribeFromPushNotifications = async (): Promise<boolean> => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return false;

    try {
        const registration = await getActiveRegistration();
        if (!registration) return true;

        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) return true;

        if (!(await removeEndpointFromServer(subscription.endpoint))) return false;
        await subscription.unsubscribe();

        return true;
    } catch (error) {
        console.error("[push] Failed to unsubscribe:", error);
        return false;
    }
};

// Full logout: removes every server row for this device, for all accounts,
// and unsubscribes the browser, so notifications stay off until the toggle is
// switched on again after the next login. Doesn't need a valid session (works
// for logouts caused by an expired token). If the server delete fails, the
// browser unsubscribe still stops delivery and the push service then reports
// the endpoint gone, which makes the daily run delete the leftover rows.
// Never throws and is bounded by `timeoutMs`, so it can't block or fail a
// logout.
export const unsubscribeDeviceFromAllFamilies = async (timeoutMs = 3000): Promise<void> => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const work = (async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager?.getSubscription();
        if (!subscription) return;
        try {
            await removeEndpointFromServer(subscription.endpoint);
        } finally {
            await subscription.unsubscribe();
        }
    })().catch(error => {
        console.error("[push] Failed to unsubscribe device on logout:", error);
    });

    await Promise.race([work, new Promise<void>(resolve => setTimeout(resolve, timeoutMs))]);
};

export type PushNotificationStatus = "subscribed" | "unsubscribed" | "denied" | "unsupported";

// Reports whether this device has notifications on (for its logged-in
// accounts), without prompting for permission — used to set the initial
// state of the settings toggle. Checks the server too, since the browser
// subscription survives a logout while the server rows don't.
export const getPushNotificationStatus = async (): Promise<PushNotificationStatus> => {
    if (typeof window === "undefined") return "unsupported";
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
    if (Notification.permission === "denied") return "denied";

    try {
        const registration = await getActiveRegistration();
        if (!registration) return "unsubscribed";

        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) return "unsubscribed";

        const res = await appFetch("/api/notifications/status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!res.ok) return "unsubscribed";

        const data = await res.json();
        return data.subscribed ? "subscribed" : "unsubscribed";
    } catch {
        return "unsubscribed";
    }
};
