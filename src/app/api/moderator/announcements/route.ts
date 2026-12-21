import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { announcementSelect, todayIST } from "@/utils/announcementUtils";

/**
 * Pending announcements to review, accepted ones still running (which can be
 * taken down), and ended ones kept as a record until a moderator deletes them.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;
    if (!authId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const today = todayIST();

    const [pending, approved, ended] = await Promise.all([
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
      // Ended, whether accepted or never reviewed. Newest first.
      prisma.announcement.findMany({
        where: { authId, endDate: { lt: today } },
        select: announcementSelect,
        orderBy: [{ endDate: "desc" }, { id: "desc" }],
      }),
    ]);

    return NextResponse.json({ pending, approved, ended, isModerator: decoded.userType === "Moderator" });
  } catch (error) {
    console.error("Error fetching moderator announcements:", error);
    if (error instanceof Error && error.name === "JsonWebTokenError") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}
