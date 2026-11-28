import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/utils/auth";
import { getAllAuthIds } from "@/utils/switchAccountHelpers";
import { fetchTimelinePage, parseTimelineFilter } from "@/utils/timelineUtils";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "40", 10) || 40));
    const filter = parseTimelineFilter(searchParams.get("type"));

    const token = request.cookies.get("token")?.value;
    if (!token) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const decoded = await verifyToken(token);
        const authId = decoded.authId;
        const userType = decoded.userType;

        if (!authId) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        const selectedAuthId = request.cookies.get("selectedAuthId")?.value || "";
        const { allAuthIds, updatedAt } = await getAllAuthIds(authId, userType, selectedAuthId);

        const result = await fetchTimelinePage(allAuthIds, page, limit, filter);

        return NextResponse.json({
            ...result,
            _version: updatedAt,
        });
    } catch (error) {
        console.error("Timeline API error:", error);
        if (error instanceof Error && error.name === "JsonWebTokenError") {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }
        return NextResponse.json({ error: "Failed to fetch timeline" }, { status: 500 });
    }
}
