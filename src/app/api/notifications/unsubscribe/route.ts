import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";

// Removes every push subscription row for this device (all families), used
// on full logout and when the notification toggle is turned off. Removing a
// single account from the account list goes through /subscribe instead,
// which prunes just that account's row.
//
// Deliberately does not require a valid session: a logout triggered by an
// expired/invalid token must still clear the device's rows. Possession of the
// endpoint (an unguessable URL known only to the device's browser and this
// server) is the authorization, and the delete is scoped to that endpoint.
export async function POST(request: NextRequest) {
    try {
        const { endpoint } = await request.json();
        if (!endpoint || typeof endpoint !== "string") {
            return NextResponse.json({ error: "Endpoint is required" }, { status: 400 });
        }

        await prisma.pushSubscription.deleteMany({ where: { endpoint } });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[notifications/unsubscribe] error:", error);
        return NextResponse.json({ error: "Failed to remove subscription" }, { status: 500 });
    }
}
