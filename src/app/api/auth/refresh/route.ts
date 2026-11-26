import { NextResponse } from "next/server";
import { refreshSessionFromCookie } from "@/utils/auth";

// Renews the httpOnly session cookie when it is close to expiry. The token is
// read from the request cookie and its signature verified server-side — the
// client never supplies (or can read) it.
export async function POST() {
  try {
    const { ok } = await refreshSessionFromCookie();
    if (!ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error refreshing session:", error);
    return NextResponse.json({ error: "Failed to refresh session" }, { status: 500 });
  }
}
