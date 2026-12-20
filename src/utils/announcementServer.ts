// Server-only helpers for the announcement API routes.
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { getAllAuthIds } from "@/utils/switchAccountHelpers";

/**
 * The session's own family plus the other families currently logged in on
 * this device: the same selection (the selectedAuthId cookie) the relatives
 * and other pages use. getAllAuthIds checks it against the signed list of
 * accounts the device has proven, so it can't widen access, and a family the
 * device has logged out of is left out.
 * Null when there is no valid family session (missing/invalid token, Admin).
 */
export async function getDeviceFamilies(request: NextRequest): Promise<{ authId: number; familyIds: number[] } | null> {
  const token = request.cookies.get("token")?.value;
  if (!token) return null;
  let decoded: any;
  try {
    decoded = await verifyToken(token);
  } catch {
    return null;
  }
  const authId = decoded?.authId;
  if (!authId || decoded.userType === "Admin") return null;

  const selected = request.cookies.get("selectedAuthId")?.value || "";
  const { allAuthIds } = await getAllAuthIds(authId, decoded.userType, selected);
  const familyIds = allAuthIds.includes(authId) ? allAuthIds : [authId, ...allAuthIds];
  return { authId, familyIds };
}

/** A new secret edit key, given only to the device that posts the announcement. */
export function newEditKey(): string {
  return randomBytes(24).toString("base64url");
}

export function hashEditKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function editKeyMatches(key: unknown, storedHash: string | null): boolean {
  if (typeof key !== "string" || !key || key.length > 100 || !storedHash) return false;
  const a = Buffer.from(hashEditKey(key), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** "Name's Family" labels by family id, for devices in more than one family. */
export async function familyNamesFor(familyIds: number[]): Promise<Map<number, string>> {
  if (!familyIds.length) return new Map();
  const auths = await prisma.auth.findMany({
    where: { id: { in: familyIds } },
    select: { id: true, mainMemberId: true },
  });
  const members = await prisma.member.findMany({
    where: { id: { in: auths.map(a => a.mainMemberId).filter((id): id is number => id !== null) } },
    select: { id: true, name: true },
  });
  const nameById = new Map(members.map(m => [m.id, m.name]));
  return new Map(auths.map(a => [a.id, a.mainMemberId ? nameById.get(a.mainMemberId) ?? "" : ""]));
}

/**
 * The name to store for the posting member, or null if `memberId` is not a
 * member of `familyId` (so a post can't name someone from another family).
 */
export async function posterName(familyId: number, memberId: number): Promise<string | null> {
  const member = await prisma.member.findFirst({
    where: { id: memberId, authId: familyId },
    select: { name: true },
  });
  return member?.name ?? null;
}

export const posterNotFound = () => ({
  error: "Please fix the highlighted fields",
  fields: { postedById: "Choose a member of this family" },
});
