import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { announcementSelect, todayIST } from "@/utils/announcementUtils";
import { editKeyMatches, getDeviceFamilies } from "@/utils/announcementServer";

/**
 * The device's own announcements (pending or accepted, not yet ended). The
 * device sends the ids and edit keys it kept when posting; only those whose
 * key matches, in a family this device is logged in to, come back.
 * POST rather than GET so the keys stay out of URLs and caches.
 */
export async function POST(request: NextRequest) {
  const session = await getDeviceFamilies(request).catch(() => null);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let items: { id: number; key: string }[] = [];
  try {
    const body = await request.json();
    if (Array.isArray(body?.items)) {
      items = body.items
        .filter((i: any) => Number.isInteger(i?.id) && typeof i?.key === "string")
        .slice(0, 100);
    }
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!items.length) return NextResponse.json({ data: [] });

  try {
    const keyById = new Map(items.map(i => [i.id, i.key]));
    const rows = await prisma.announcement.findMany({
      where: { id: { in: [...keyById.keys()] }, authId: { in: session.familyIds }, endDate: { gte: todayIST() } },
      select: { ...announcementSelect, editKeyHash: true },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    });
    const data = rows
      .filter(r => editKeyMatches(keyById.get(r.id), r.editKeyHash))
      .map(({ editKeyHash: _, ...a }) => a);
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching own announcements:", error);
    return NextResponse.json({ error: "Failed to fetch your announcements" }, { status: 500 });
  }
}
