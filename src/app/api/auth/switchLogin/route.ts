import { NextRequest, NextResponse } from "next/server";
import { generateToken, buildSignedAuthIds, getSignedAuthIds, setSessionCookies, tryVerifyToken } from "@/utils/auth";
import prisma from "@/db/db";

export async function POST(request: NextRequest) {
  try {
    const { account } = await request.json();

    if (!account) {
      return NextResponse.json(
        { success: false, error: "Account is required" },
        { status: 400 }
      );
    }

    // Switching needs no password, so it must be limited to accounts this
    // device has already proven (the signed `ids` list in the session token).
    // The client-side `authId` cookie list is NOT trusted for this.
    const currentToken = request.cookies.get("token")?.value;
    const current = await tryVerifyToken(currentToken);
    if (!current) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    if (current.userType !== "Admin") {
      const signed = await getSignedAuthIds(current);
      if (typeof account !== "string" || !signed.includes(account)) {
        return NextResponse.json(
          { success: false, error: "Please log in to this account again" },
          { status: 403 }
        );
      }
    }

    let login = null;
    let userType = null;

    // FIRST: Try moderator login (with full account string)
    const moderatorAccount = await prisma.auth.findUnique({
      where: { moderatorAuthId: account },
      include: {
        moderatorList: {
          select: {
            moderatorName: true,
            moderatorContact: true,
          },
        },
      },
    });

    if (moderatorAccount) {
      login = moderatorAccount;
      userType = "Moderator";
    } else {
      const memberAccount = await prisma.auth.findUnique({
        where: { memberAuthId: account },
        include: {
          moderatorList: {
            select: {
              moderatorName: true,
              moderatorContact: true,
            },
          },
        },
      });

      if (memberAccount) {
        login = memberAccount;
        userType = "Member";
      }
    }

    if (!login) {
      return NextResponse.json(
        { success: false, error: "Invalid credentials" },
        { status: 403 }
      );
    }

    // Fetch main member name if mainMemberId exists
    let mainMemberName = null;
    if (login.mainMemberId) {
      const member = await prisma.member.findUnique({
        where: { id: login.mainMemberId },
        select: { name: true }
      });
      mainMemberName = member?.name || null;
    }

    const ids = await buildSignedAuthIds(currentToken, []);
    const token = await generateToken({
      authId: login.id,
      memberId: login.mainMemberId,
      userType,
      ids,
    });

    const response = NextResponse.json({
      success: true,
      message: "Login successful",
      userType,
      authId: account,
      familyId: login.id,
      mainMemberName,
      moderators: login.moderatorList
    });
    setSessionCookies(response.cookies, token, userType as string);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}