import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { announcementInputSchema, announcementSelect, fieldErrors, todayIST } from "@/utils/announcementUtils";
import { familyNamesFor, getDeviceFamilies, hashEditKey, newEditKey, posterName, posterNotFound } from "@/utils/announcementServer";

/** Pending announcements a family may hold at once, so the moderator's queue can't be flooded. */
const MAX_PENDING_PER_FAMILY = 30;

/**
 * Accepted announcements that haven't ended yet, from every family this device
 * is logged in to (not just the active one), so the daily popup reaches
 * everyone in the family whichever family their device has switched to.
 * Shown on the announce page and in the daily popup.
 */
export async function GET(request: NextRequest) {
  const session = await getDeviceFamilies(request).catch(() => null);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { familyIds } = session;
    const rows = await prisma.announcement.findMany({
      where: { authId: { in: familyIds }, status: "approved", endDate: { gte: todayIST() } },
      select: { ...announcementSelect, authId: true },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    });

    // Label each with its family when the device is in more than one.
    const names = familyIds.length > 1 && rows.length
      ? await familyNamesFor([...new Set(rows.map(r => r.authId))])
      : new Map<number, string>();

    const data = rows.map(({ authId: familyId, ...a }) => ({ ...a, familyName: names.get(familyId) || null }));
    return NextResponse.json({ data, today: todayIST() });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}

/**
 * Any family member can submit; it waits for a moderator to accept it. The
 * response carries a secret edit key: the device keeps it to edit its own
 * announcement later (only its hash is stored).
 */
export async function POST(request: NextRequest) {
  const session = await getDeviceFamilies(request).catch(() => null);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { authId } = session;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = announcementInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields", fields: fieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  try {
    const pending = await prisma.announcement.count({ where: { authId, status: "pending" } });
    if (pending >= MAX_PENDING_PER_FAMILY) {
      return NextResponse.json(
        { error: "Too many announcements are waiting for review. Please try again after a moderator has looked at them." },
        { status: 429 }
      );
    }

    const postedBy = await posterName(authId, parsed.data.postedById);
    if (!postedBy) return NextResponse.json(posterNotFound(), { status: 400 });

    const editKey = newEditKey();
    const created = await prisma.announcement.create({
      data: { ...parsed.data, postedBy, authId, status: "pending", editKeyHash: hashEditKey(editKey) },
      select: { id: true },
    });

    return NextResponse.json({
      success: true,
      id: created.id,
      editKey,
      // The family it was posted to, so the page can list that family's moderators.
      familyId: authId,
      message: "Announcement sent. It will be shown once a moderator accepts it.",
    });
  } catch (error) {
    console.error("Error creating announcement:", error);
    return NextResponse.json({ error: "Failed to send announcement" }, { status: 500 });
  }
}
