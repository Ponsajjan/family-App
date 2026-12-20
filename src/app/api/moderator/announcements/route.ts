import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { announcementSelect, todayIST } from "@/utils/announcementUtils";

/** Pending announcements to review, and accepted ones still running (which can be taken down). */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;
    if (!authId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const today = todayIST();

    // Ended announcements are no longer shown anywhere: clear them out.
    await prisma.announcement.deleteMany({ where: { authId, endDate: { lt: today } } });

    const [pending, approved] = await Promise.all([
      prisma.announcement.findMany({
        where: { authId, status: "pending" },
        select: announcementSelect,
        orderBy: { createdAt: "asc" },
      }),
      prisma.announcement.findMany({
        where: { authId, status: "approved" },
        select: announcementSelect,
        orderBy: [{ startDate: "asc" }, { id: "asc" }],
      }),
    ]);

    return NextResponse.json({ pending, approved, isModerator: decoded.userType === "Moderator" });
  } catch (error) {
    console.error("Error fetching moderator announcements:", error);
    if (error instanceof Error && error.name === "JsonWebTokenError") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}
