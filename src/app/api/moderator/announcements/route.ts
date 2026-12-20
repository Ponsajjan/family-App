import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { announcementSelect, todayIST } from "@/utils/announcementUtils";
import { familyNamesFor, getDeviceFamilies } from "@/utils/announcementServer";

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

    // The device's other families: only how many are waiting in each, so the
    // page can say to switch family to review them. Moderating stays per family.
    const session = await getDeviceFamilies(request).catch(() => null);
    const otherIds = (session?.familyIds ?? []).filter(id => id !== authId);
    let otherFamilies: { name: string; pending: number }[] = [];
    if (otherIds.length) {
      const [counts, names] = await Promise.all([
        prisma.announcement.groupBy({
          by: ["authId"],
          where: { authId: { in: otherIds }, status: "pending", endDate: { gte: today } },
          _count: { _all: true },
        }),
        familyNamesFor(otherIds),
      ]);
      const countById = new Map(counts.map(c => [c.authId, c._count._all]));
      otherFamilies = otherIds.map(id => ({ name: names.get(id) || "Another", pending: countById.get(id) ?? 0 }));
    }

    return NextResponse.json({ pending, approved, ended, otherFamilies, isModerator: decoded.userType === "Moderator" });
  } catch (error) {
    console.error("Error fetching moderator announcements:", error);
    if (error instanceof Error && error.name === "JsonWebTokenError") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}
