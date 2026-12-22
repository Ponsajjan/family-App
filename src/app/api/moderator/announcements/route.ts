import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { announcementSelect, todayIST } from "@/utils/announcementUtils";

/** Ended announcements per page (that list keeps growing, so it is paged). */
const ENDED_PAGE_SIZE = 20;

/**
 * Default: pending announcements to review and accepted ones still running,
 * together (both stay short).
 * `?list=ended&page=N`: one page of ended ones, newest first, kept as a record
 * until a moderator deletes them; loaded only when that list is opened.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;
    if (!authId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const today = todayIST();

    const isModerator = decoded.userType === "Moderator";
    const { searchParams } = new URL(request.url);

    if (searchParams.get("list") === "ended") {
      const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
      // Ended, whether accepted or never reviewed. One extra row says if there is more.
      const rows = await prisma.announcement.findMany({
        where: { authId, endDate: { lt: today } },
        select: announcementSelect,
        orderBy: [{ endDate: "desc" }, { id: "desc" }],
        skip: (page - 1) * ENDED_PAGE_SIZE,
        take: ENDED_PAGE_SIZE + 1,
      });
      return NextResponse.json({
        ended: rows.slice(0, ENDED_PAGE_SIZE),
        hasMore: rows.length > ENDED_PAGE_SIZE,
        isModerator,
      });
    }

    const [pending, approved] = await Promise.all([
      prisma.announcement.findMany({
        where: { authId, status: "pending", endDate: { gte: today } },
        select: announcementSelect,
        orderBy: { createdAt: "asc" },
      }),
      prisma.announcement.findMany({
        where: { authId, status: "approved", endDate: { gte: today } },
        select: announcementSelect,
        orderBy: [{ startDate: "asc" }, { id: "asc" }],
      }),
    ]);

    return NextResponse.json({ pending, approved, isModerator });
  } catch (error) {
    console.error("Error fetching moderator announcements:", error);
    if (error instanceof Error && error.name === "JsonWebTokenError") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}
