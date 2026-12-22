import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { posterName, posterNotFound } from "@/utils/announcementServer";
import { notifyAnnouncementIfDue } from "@/utils/announcementPush";
import { announcementInputSchema, fieldErrors, todayIST } from "@/utils/announcementUtils";

type Ctx = { params: Promise<{ id: string }> };

/** Checks the session is a moderator of the family that owns the announcement. */
async function authorize(request: NextRequest, ctx: Ctx) {
  const token = request.cookies.get("token")?.value;
  if (!token) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const id = parseInt((await ctx.params).id, 10);
  if (isNaN(id)) return { error: NextResponse.json({ error: "Invalid announcement ID" }, { status: 400 }) };

  let decoded: any;
  try {
    decoded = await verifyToken(token);
  } catch {
    return { error: NextResponse.json({ error: "Invalid token" }, { status: 401 }) };
  }
  if (!decoded.authId) return { error: NextResponse.json({ error: "Invalid token" }, { status: 401 }) };
  if (decoded.userType !== "Moderator") {
    return { error: NextResponse.json({ error: "Access denied: Moderator access required" }, { status: 403 }) };
  }

  const announcement = await prisma.announcement.findFirst({
    where: { id, authId: decoded.authId },
    select: { id: true, authId: true, status: true, endDate: true },
  });
  if (!announcement) return { error: NextResponse.json({ error: "Announcement not found" }, { status: 404 }) };

  return { announcement };
}

/** Accept a pending announcement. */
export async function PATCH(request: NextRequest, ctx: Ctx) {
  try {
    const { error, announcement } = await authorize(request, ctx);
    if (error) return error;

    if (announcement.status === "approved") {
      return NextResponse.json({ success: true, message: "Already accepted" });
    }
    // E.g. a list left open past midnight: it can only be deleted now.
    if (announcement.endDate < todayIST()) {
      return NextResponse.json(
        { error: "This announcement has already ended, so it can't be accepted. It is now under Ended." },
        { status: 409 }
      );
    }
    await prisma.announcement.update({
      where: { id: announcement.id },
      data: { status: "approved", approvedAt: new Date() },
    });
    // Push now if its day-before has already come; otherwise the daily run
    // sends it the day before it starts. Awaited (serverless hosts freeze
    // after the response), but it never fails the accept.
    await notifyAnnouncementIfDue(announcement.id);
    return NextResponse.json({ success: true, message: "Announcement accepted" });
  } catch (err) {
    console.error("Error accepting announcement:", err);
    return NextResponse.json({ error: "Failed to accept announcement" }, { status: 500 });
  }
}

/** Edit an announcement's details. Its status (pending or accepted) is unchanged. */
export async function PUT(request: NextRequest, ctx: Ctx) {
  try {
    const { error, announcement } = await authorize(request, ctx);
    if (error) return error;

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

    const postedBy = await posterName(announcement.authId, parsed.data.postedById);
    if (!postedBy) return NextResponse.json(posterNotFound(), { status: 400 });

    await prisma.announcement.update({
      where: { id: announcement.id },
      data: { ...parsed.data, postedBy },
    });
    // An accepted one moved to start tomorrow or earlier gets its push now
    // (only if it hasn't had one; there is only ever one).
    if (announcement.status === "approved") await notifyAnnouncementIfDue(announcement.id);
    return NextResponse.json({ success: true, message: "Announcement updated" });
  } catch (err) {
    console.error("Error editing announcement:", err);
    return NextResponse.json({ error: "Failed to update announcement" }, { status: 500 });
  }
}

/** Reject a pending announcement, take down an accepted one, or delete an ended one. Either way it is deleted. */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    const { error, announcement } = await authorize(request, ctx);
    if (error) return error;

    await prisma.announcement.delete({ where: { id: announcement.id } });
    return NextResponse.json({
      success: true,
      message: announcement.status === "approved" ? "Announcement removed" : "Announcement rejected",
    });
  } catch (err) {
    console.error("Error deleting announcement:", err);
    return NextResponse.json({ error: "Failed to update announcement" }, { status: 500 });
  }
}
