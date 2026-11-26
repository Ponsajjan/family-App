// Server-only JWT/session helpers.
//
// IMPORTANT: this module must NOT carry a 'use server' directive. With that
// directive every export becomes a browser-callable server action, which let
// any visitor mint/re-sign tokens. Only import this from route handlers,
// server actions or other server code — never from a 'use client' module.
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import prisma from "@/db/db";
import dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

/** Session lifetime (seconds) — matches the JWT `expiresIn`. */
export const TOKEN_MAX_AGE = 180 * 24 * 60 * 60; // 180 days
/** Renew the token when it has less than this left (seconds). */
const RENEW_BUFFER = 90 * 24 * 60 * 60; // 90 days
/** Upper bound on the signed list of family accounts proven on this device. */
const MAX_SIGNED_IDS = 20;

export const generateToken = async (payload: object): Promise<string> => {
  return new Promise((resolve, reject) => {
    jwt.sign(payload, JWT_SECRET, { expiresIn: "180d" }, (error, token) => {
      if (error) reject(error);
      else resolve(token as string);
    });
  });
};

export const verifyToken = async (token: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, JWT_SECRET, (error, decoded) => {
      if (error) reject(error);
      else resolve(decoded);
    });
  });
};

/** Minimal shape shared by `cookies()` (next/headers) and `NextResponse#cookies`. */
type CookieWriter = {
  set: (name: string, value: string, options?: Record<string, unknown>) => unknown;
};

const isProd = process.env.NODE_ENV === 'production';

/**
 * Sets the session cookies. `token` is httpOnly so page scripts can never
 * read it; `access` (the user type) stays readable because the UI and the
 * proxy use it for routing decisions — it carries no authority by itself.
 */
export function setSessionCookies(target: CookieWriter, token: string, access: string, maxAge: number = TOKEN_MAX_AGE) {
  target.set("token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  target.set("access", access, {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

/**
 * The family account strings (memberAuthId / moderatorAuthId) that the holder
 * of this verified token has proven access to on this device. Always includes
 * the token's own family account(s); tokens issued before this list existed
 * degrade to just those.
 */
export async function getSignedAuthIds(decoded: any): Promise<string[]> {
  const ids = new Set<string>();
  if (decoded && Array.isArray(decoded.ids)) {
    for (const id of decoded.ids) {
      if (typeof id === 'string' && id) ids.add(id);
    }
  }
  const authId = decoded?.authId;
  if (typeof authId === 'number' && authId > 0 && decoded.userType !== 'Admin') {
    const own = await prisma.auth.findUnique({
      where: { id: authId },
      select: { memberAuthId: true, moderatorAuthId: true },
    });
    if (own?.memberAuthId) ids.add(own.memberAuthId);
    // Moderator login requires the moderator password on top of an existing
    // member session for the same family, so it proves both accounts.
    if (decoded.userType === 'Moderator' && own?.moderatorAuthId) ids.add(own.moderatorAuthId);
  }
  return [...ids];
}

/** Verifies a raw token value; returns null instead of throwing. */
export async function tryVerifyToken(token: string | undefined | null): Promise<any | null> {
  if (!token) return null;
  try {
    return await verifyToken(token);
  } catch {
    return null;
  }
}

/**
 * Builds the signed `ids` claim for a newly issued token: whatever the
 * device's current (verified) token already proved, plus the accounts just
 * proven by this request. Newest entries win when the list is capped.
 */
export async function buildSignedAuthIds(previousToken: string | undefined | null, newlyProven: (string | null | undefined)[]): Promise<string[]> {
  const prev = await tryVerifyToken(previousToken);
  const prevIds = prev ? await getSignedAuthIds(prev) : [];
  const added = newlyProven.filter((id): id is string => typeof id === 'string' && !!id);
  const merged = [...prevIds.filter(id => !added.includes(id)), ...added];
  return merged.slice(-MAX_SIGNED_IDS);
}

/**
 * Re-validates the session cookie and renews it when close to expiry. Reads
 * the token from the request cookie itself (never from an argument) and
 * verifies its signature before re-signing anything. Also re-issues the
 * cookie with httpOnly/secure/sameSite attributes so sessions created before
 * those attributes existed are upgraded in place.
 */
export async function refreshSessionFromCookie(): Promise<{ ok: boolean }> {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return { ok: false };

  const decoded = await tryVerifyToken(token);
  if (!decoded || !decoded.exp) {
    // Invalid, tampered or expired token — clear the session.
    cookieStore.delete("token");
    cookieStore.delete("access");
    return { ok: false };
  }

  const now = Math.floor(Date.now() / 1000);
  const remaining = decoded.exp - now;
  const access = typeof decoded.userType === 'string' ? decoded.userType : (cookieStore.get("access")?.value || "");

  if (remaining < RENEW_BUFFER) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { iat, exp, ...safePayload } = decoded;
    const newToken = await generateToken(safePayload);
    setSessionCookies(cookieStore, newToken, access, TOKEN_MAX_AGE);
  } else {
    setSessionCookies(cookieStore, token, access, remaining);
  }
  return { ok: true };
}
