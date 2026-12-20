import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";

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
    select: { id: true, status: true },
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
    await prisma.announcement.update({
      where: { id: announcement.id },
      data: { status: "approved", approvedAt: new Date() },
    });
    return NextResponse.json({ success: true, message: "Announcement accepted" });
  } catch (err) {
    console.error("Error accepting announcement:", err);
    return NextResponse.json({ error: "Failed to accept announcement" }, { status: 500 });
  }
}

/** Reject a pending announcement, or take down an accepted one. Either way it is deleted. */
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
