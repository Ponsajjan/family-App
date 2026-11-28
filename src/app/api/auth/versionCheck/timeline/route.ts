import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/utils/auth";
import { getAllAuthIds } from "@/utils/switchAccountHelpers";

/**
 * Tells the timeline page whether its cached pages are stale. It only reports a
 * mismatch; the page then re-fetches every loaded page through /api/timeline, so the
 * pages stay consistent with each other (splicing in a fresh page 1 could duplicate or
 * skip events at the page boundaries once data has changed).
 */
export async function GET(request: NextRequest) {
    const token = request.cookies.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const clientVersion = searchParams.get("version");

    try {
        const decoded = await verifyToken(token);
        const authId = decoded.authId;
        const userType = decoded.userType;
        const selectedAuthId = request.cookies.get("selectedAuthId")?.value || "";

        const { updatedAt } = await getAllAuthIds(authId, userType, selectedAuthId);

        return NextResponse.json({ mismatch: clientVersion !== JSON.stringify(updatedAt) });
    } catch (error) {
        console.error("Timeline Version Check Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
