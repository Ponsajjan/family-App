import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { sendTodayEventNotifications } from "@/utils/pushNotify";

export const runtime = "nodejs";

// Lets an external scheduler (system cron, Docker cron, GitHub Actions, etc.)
// trigger the daily push run too — the in-process scheduler in
// src/instrumentation.ts covers single-instance self-hosting by default,
// this route is the escape hatch for every other deployment shape.
export async function GET(request: NextRequest) {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
        return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
    }

    // Header only (query strings end up in access logs / proxies). Accepts
    // `x-cron-secret: <secret>` or `Authorization: Bearer <secret>`.
    const authHeader = request.headers.get("authorization") || "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
    const provided = request.headers.get("x-cron-secret") || bearer;
    if (!secretsMatch(provided, secret)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const result = await sendTodayEventNotifications();
        return NextResponse.json({ success: true, ...result });
    } catch (error) {
        console.error("[cron/notifications] error:", error);
        return NextResponse.json({ error: "Failed to send notifications" }, { status: 500 });
    }
}


function secretsMatch(provided: string, expected: string): boolean {
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length) {
        // Still do a constant-time compare so the length check isn't the only work done.
        timingSafeEqual(b, b);
        return false;
    }
    return timingSafeEqual(a, b);
}
