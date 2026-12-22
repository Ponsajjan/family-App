import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { announcementInputSchema, fieldErrors } from "@/utils/announcementUtils";
import { editKeyMatches, getDeviceFamilies, posterName, posterNotFound } from "@/utils/announcementServer";

type Ctx = { params: Promise<{ id: string }> };

/** Loads the announcement if it is in one of this device's families and the edit key matches. */
async function findOwn(request: NextRequest, ctx: Ctx, editKey: unknown) {
  const session = await getDeviceFamilies(request).catch(() => null);
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const id = parseInt((await ctx.params).id, 10);
  if (isNaN(id)) return { error: NextResponse.json({ error: "Invalid announcement ID" }, { status: 400 }) };

  const existing = await prisma.announcement.findFirst({
    where: { id, authId: { in: session.familyIds } },
    select: { id: true, authId: true, status: true, editKeyHash: true },
  });
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!existing || !editKeyMatches(editKey, existing.editKeyHash)) {
    return { error: NextResponse.json({ error: "Announcement not found. A moderator may have rejected it." }, { status: 404 }) };
  }
  // Once a moderator has accepted it, it is theirs to manage.
  if (existing.status !== "pending") {
    return { error: NextResponse.json({ error: "A moderator has already accepted this announcement, contact moderator for further changes." }, { status: 409 }) };
  }
  return { existing };
}

/** Edit your own announcement while it is still waiting for a moderator. */
export async function PUT(request: NextRequest, ctx: Ctx) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { editKey, ...fields } = body ?? {};

  try {
    const { error, existing } = await findOwn(request, ctx, editKey);
    if (error) return error;

    const parsed = announcementInputSchema.safeParse(fields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fix the highlighted fields", fields: fieldErrors(parsed.error) },
        { status: 400 }
      );
    }

    // The poster must be in the announcement's own family.
    const postedBy = await posterName(existing.authId, parsed.data.postedById);
    if (!postedBy) return NextResponse.json(posterNotFound(), { status: 400 });

    // Only while still pending, so the moderator reviews the final text.
    const { count } = await prisma.announcement.updateMany({
      where: { id: existing.id, status: "pending" },
      data: { ...parsed.data, postedBy },
    });
    if (!count) {
      return NextResponse.json({ error: "A moderator has already reviewed this announcement, contact moderator for further changes." }, { status: 409 });
    }
    return NextResponse.json({ success: true, message: "Saved. It is still waiting for a moderator to accept it." });
  } catch (error) {
    console.error("Error editing own announcement:", error);
    return NextResponse.json({ error: "Failed to save announcement" }, { status: 500 });
  }
}

/** Delete your own announcement while it is still waiting for a moderator. Body: { editKey }. */
export async function DELETE(request: NextRequest, ctx: Ctx) {
  let editKey: unknown;
  try {
    editKey = (await request.json())?.editKey;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const { error, existing } = await findOwn(request, ctx, editKey);
    if (error) return error;

    const { count } = await prisma.announcement.deleteMany({ where: { id: existing.id, status: "pending" } });
    if (!count) {
      return NextResponse.json({ error: "A moderator has already reviewed this announcement, so it can no longer be deleted." }, { status: 409 });
    }
    return NextResponse.json({ success: true, message: "Announcement deleted" });
  } catch (error) {
    console.error("Error deleting own announcement:", error);
    return NextResponse.json({ error: "Failed to delete announcement" }, { status: 500 });
  }
}
