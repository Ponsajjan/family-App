import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { announcementInputSchema, announcementSelect, fieldErrors, todayIST } from "@/utils/announcementUtils";

/** Pending announcements a family may hold at once, so the moderator's queue can't be flooded. */
const MAX_PENDING_PER_FAMILY = 30;

async function getAuthId(request: NextRequest): Promise<number | null> {
  const token = request.cookies.get("token")?.value;
  if (!token) return null;
  try {
    const decoded = await verifyToken(token);
    return decoded.authId ?? null;
  } catch {
    return null;
  }
}

/** Accepted announcements that haven't ended yet: shown on the announce page and in the daily popup. */
export async function GET(request: NextRequest) {
  const authId = await getAuthId(request);
  if (!authId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await prisma.announcement.findMany({
      where: { authId, status: "approved", endDate: { gte: todayIST() } },
      select: announcementSelect,
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    });
    return NextResponse.json({ data, today: todayIST() });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}

/** Any family member can submit; it waits for a moderator to accept it. */
export async function POST(request: NextRequest) {
  const authId = await getAuthId(request);
  if (!authId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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

    await prisma.announcement.create({
      data: { ...parsed.data, authId, status: "pending" },
    });

    return NextResponse.json({
      success: true,
      message: "Announcement sent. It will be shown once a moderator accepts it.",
    });
  } catch (error) {
    console.error("Error creating announcement:", error);
    return NextResponse.json({ error: "Failed to send announcement" }, { status: 500 });
  }
}
