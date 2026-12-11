import { NextRequest, NextResponse } from "next/server";
import { getSignedAuthIds, verifyToken } from "@/utils/auth";
import prisma from "@/db/db";

interface SubscribeBody {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    // true only when the user switches the notification toggle ON. Every
    // other sync (login, switch, account removal, app load) leaves it unset
    // and only updates a device that is already opted in.
    enable?: boolean;
}

// Resolves the numeric Auth ids of every family account logged in on this
// device: the `authId` account-list cookie (all logged-in accounts, NOT the
// `selectedAuthId` toggle subset — an account toggled off in the switcher is
// still logged in and must keep its notifications), intersected with the
// accounts the verified session token has proven, plus the token's own
// family. The cookie is client-controlled, so the intersection stops a
// device from subscribing to families it never logged into.
async function getLoggedInAuthIds(request: NextRequest, decoded: any): Promise<number[]> {
    if (decoded?.userType === "Admin") return [];

    let listed: string[] = [];
    const cookie = request.cookies.get("authId")?.value;
    if (cookie) {
        try {
            const parsed = JSON.parse(cookie);
            listed = (Array.isArray(parsed) ? parsed : [parsed]).filter(
                (id): id is string => typeof id === "string" && id.length > 0
            );
        } catch {
            // Malformed cookie: fall back to the active family only.
        }
    }

    const signed = new Set(await getSignedAuthIds(decoded));
    const proven = listed.filter(id => signed.has(id));

    const authIds = new Set<number>();
    if (typeof decoded?.authId === "number" && decoded.authId > 0) authIds.add(decoded.authId);
    if (proven.length > 0) {
        const auths = await prisma.auth.findMany({
            where: { OR: [{ memberAuthId: { in: proven } }, { moderatorAuthId: { in: proven } }] },
            select: { id: true },
        });
        auths.forEach(a => authIds.add(a.id));
    }
    return [...authIds];
}

// Syncs this device's push subscription with the accounts logged in on it:
// creates a row for every logged-in family and deletes this device's rows for
// families that are no longer logged in (e.g. one account removed from the
// account list).
//
// The device's rows are the record that its notification toggle is ON: only
// an `enable: true` request (the toggle being switched on) may create rows for
// a device that has none. Otherwise a device that turned notifications off or
// logged out (both delete all its rows) is left alone.
export async function POST(request: NextRequest) {
    const token = request.cookies.get("token")?.value;
    if (!token) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const decoded = await verifyToken(token);
        if (!decoded?.authId && decoded?.userType !== "Admin") {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        const body: SubscribeBody = await request.json();
        if (!body?.endpoint || !body?.keys?.p256dh || !body?.keys?.auth) {
            return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
        }
        const { endpoint } = body;
        const { p256dh, auth: authKey } = body.keys;

        const authIds = await getLoggedInAuthIds(request, decoded);
        // Rows live as long as the login session: copy the verified token's
        // expiry. Syncs run right after each token refresh, so this moves
        // forward whenever the session is renewed.
        const expiresAt = typeof decoded?.exp === "number" ? new Date(decoded.exp * 1000) : null;

        const enabled = await prisma.$transaction(async tx => {
            if (body.enable !== true) {
                const optedIn = await tx.pushSubscription.count({ where: { endpoint } });
                if (optedIn === 0) return false;
            }
            await tx.pushSubscription.deleteMany({
                where: { endpoint, authId: { notIn: authIds } },
            });
            for (const authId of authIds) {
                await tx.pushSubscription.upsert({
                    where: { endpoint_authId: { endpoint, authId } },
                    update: { p256dh, authKey, expiresAt },
                    create: { authId, endpoint, p256dh, authKey, expiresAt },
                });
            }
            return true;
        });

        return NextResponse.json({ success: true, enabled, families: enabled ? authIds.length : 0 });
    } catch (error) {
        console.error("[notifications/subscribe] error:", error);
        if (error instanceof Error && error.name === "JsonWebTokenError") {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }
        return NextResponse.json({ error: "Failed to save subscription" }, { status: 500 });
    }
}
