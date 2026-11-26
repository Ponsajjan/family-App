import { NextRequest, NextResponse } from "next/server";
import { generateToken, verifyToken, buildSignedAuthIds, setSessionCookies } from "@/utils/auth";
import prisma from "@/db/db";

export async function POST(request: NextRequest) {
    try {
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const decoded = await verifyToken(token);
        const authId = decoded.authId;
        const userType = decoded.userType;

        if (!authId) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        // Verify that the user is currently logged in as a moderator
        if (userType !== "Moderator") {
            return NextResponse.json(
                { error: "Not logged in as moderator" },
                { status: 403 }
            );
        }

        // Get the auth record
        const login = await prisma.auth.findUnique({
            where: {
                id: authId,
            },
        });

        if (!login) {
            return NextResponse.json(
                { error: "Auth record not found" },
                { status: 404 }
            );
        }

        // Generate token for member
        // Leaving moderator mode drops the moderator account from the signed
        // list, so getting back in requires the moderator password again.
        const ids = (await buildSignedAuthIds(token, [login.memberAuthId]))
            .filter(id => id !== login.moderatorAuthId);
        const newtoken = await generateToken({
            authId: login.id,
            memberId: login.mainMemberId,
            userType: "Member",
            ids,
        });

        const response = NextResponse.json({
            success: true,
            message: "Logout from moderator successful",
            userType: "Member",
            authId: login.memberAuthId,
            oldAuthId: login.moderatorAuthId
        }, { status: 200 });
        setSessionCookies(response.cookies, newtoken, "Member");
        return response;

    } catch (error) {
        console.error("Error logging out from moderator:", error);
        // Handle token verification errors
        if (error instanceof Error && error.name === 'JsonWebTokenError') {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }
        return NextResponse.json(
            { error: "Failed to logout from moderator" },
            { status: 500 }
        );
    }
}
