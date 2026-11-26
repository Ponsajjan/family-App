import prisma from "@/db/db";
import { cookies } from "next/headers";
import { getSignedAuthIds, tryVerifyToken } from "@/utils/auth";

/**
 * Reads and verifies the session token from the request cookie and returns
 * the verified payload plus the family account strings it has proven.
 * Returns null outside a request scope or for a missing/invalid token.
 */
async function getVerifiedSessionAccounts(): Promise<{ decoded: any; signed: Set<string> } | null> {
    try {
        const cookieStore = await cookies();
        const decoded = await tryVerifyToken(cookieStore.get("token")?.value);
        if (!decoded) return null;
        return { decoded, signed: new Set(await getSignedAuthIds(decoded)) };
    } catch {
        return null;
    }
}

/**
 * Resolves all numeric Auth IDs that a user has access to,
 * along with their respective update timestamps.
 *
 * @param authId          - The numeric auth ID of the currently logged-in user (from JWT).
 * @param selectedAuthId  - (Optional) Raw cookie value of "selectedAuthId" (a JSON-stringified string[]).
 * @returns               - Object containing IDs, the latest timestamp, and a map of all timestamps.
 */
export async function getAllAuthIds(authId: number, userType: string, selectedAuthId?: string): Promise<{
    allAuthIds: number[];
    updatedAt: Record<string, number>
}> {
    // The selectedAuthId cookie is client-controlled, so it is only a
    // *selection*: it is intersected below with the signed list of accounts
    // this device has proven (carried in the verified session token).
    const session = await getVerifiedSessionAccounts();
    const isAdmin = userType === 'Admin' && session?.decoded?.userType === 'Admin';

    if (isAdmin && (!selectedAuthId || selectedAuthId === '[]')) {
        const allAuths = await prisma.auth.findMany({
            select: { id: true, updatedAt: true, memberAuthId: true, moderatorAuthId: true }
        });
        const updatedAt: Record<string, number> = {};
        allAuths.forEach(a => {
            if (a.memberAuthId) updatedAt[a.memberAuthId] = a.updatedAt.getTime();
            if (a.moderatorAuthId) updatedAt[a.moderatorAuthId] = a.updatedAt.getTime();
        });
        return {
            allAuthIds: allAuths.map(a => a.id),
            updatedAt
        };
    }

    let loginAuthIds: string[] = [];
    if (selectedAuthId) {
        try {
            const parsed = JSON.parse(selectedAuthId);
            loginAuthIds = Array.isArray(parsed) ? parsed : [String(parsed)];
        } catch (e) {
            loginAuthIds = [selectedAuthId];
        }
    }
    loginAuthIds = loginAuthIds.filter((id): id is string => typeof id === 'string' && !!id);
    if (!isAdmin) {
        // Drop anything the device hasn't proven. Sessions from before the
        // signed list existed (or with no valid token) degrade to just the
        // token's own family via the fallback below.
        const signed = session?.signed ?? new Set<string>();
        loginAuthIds = loginAuthIds.filter(id => signed.has(id));
    }

    const updatedAt: Record<any, number> = {};

    if (loginAuthIds.length > 0) {
        try {
            const authRecords = await prisma.auth.findMany({
                where: {
                    OR: [
                        { memberAuthId: { in: loginAuthIds.filter(Boolean) } },
                        { moderatorAuthId: { in: loginAuthIds.filter(Boolean) } }
                    ]
                },
                select: {
                    id: true,
                    memberAuthId: true,
                    moderatorAuthId: true,
                    updatedAt: true
                }
            });

            const switchedIds = authRecords.map(record => {
                const ts = record.updatedAt.getTime();
                if (record.memberAuthId && loginAuthIds.includes(record.memberAuthId)) {
                    updatedAt[record.memberAuthId] = ts;
                }
                if (record.moderatorAuthId && loginAuthIds.includes(record.moderatorAuthId)) {
                    updatedAt[record.moderatorAuthId] = ts;
                }
                return record.id;
            });

            return {
                allAuthIds: [...new Set(switchedIds)].filter(id => typeof id === 'number' && !isNaN(id)),
                updatedAt
            };
        } catch (e) {
            console.error("Error fetching auth records in getAllAuthIds:", e);
        }
    }

    // Fallback: Fetch the single record for the primary authId to get its updatedAt
    const primaryRecord = await prisma.auth.findUnique({
        where: { id: authId },
        select: {
            updatedAt: true,
            memberAuthId: true,
            moderatorAuthId: true
        }
    });

    const primaryTs = primaryRecord?.updatedAt.getTime() || 0;
    if (userType === 'Member' && primaryRecord?.memberAuthId) {
        updatedAt[primaryRecord.memberAuthId] = primaryTs;
    }
    if (userType === 'Moderator' && primaryRecord?.moderatorAuthId) {
        updatedAt[primaryRecord.moderatorAuthId] = primaryTs;
    }

    return {
        allAuthIds: [authId].filter(id => typeof id === 'number' && !isNaN(id)),
        updatedAt
    };
}


export async function getSelectedMembersData(mainMemberId: number, loginAuthIds: string[]) {
    let switchAccounts: { authId: string; name: string | null }[] = [];
    let member: { name: string | null } | null = null;

    if (loginAuthIds.length > 0) {
        try {
            const authRecords = await prisma.auth.findMany({
                where: {
                    OR: [
                        { memberAuthId: { in: loginAuthIds.filter(Boolean) } },
                        { moderatorAuthId: { in: loginAuthIds.filter(Boolean) } }
                    ]
                },
                select: {
                    memberAuthId: true,
                    moderatorAuthId: true,
                    mainMemberId: true,
                }
            });

            const mainMemberIds = authRecords
                .map(a => a.mainMemberId)
                .filter((id): id is number => id !== null);

            const members = await prisma.member.findMany({
                where: { id: { in: mainMemberIds } },
                select: { id: true, name: true }
            });

            const memberMap = new Map(members.map(m => [m.id, m.name]));

            switchAccounts = [];
            for (const auth of authRecords) {
                const name = auth.mainMemberId ? memberMap.get(auth.mainMemberId) : null;
                if (auth.memberAuthId && loginAuthIds.includes(auth.memberAuthId)) {
                    switchAccounts.push({ authId: auth.memberAuthId, name: name || null });
                }
                if (auth.moderatorAuthId && loginAuthIds.includes(auth.moderatorAuthId)) {
                    switchAccounts.push({ authId: auth.moderatorAuthId, name: name || null });
                }
            }

            if (mainMemberId) {
                member = await prisma.member.findUnique({
                    where: { id: mainMemberId },
                    select: { name: true }
                });
            }
        } catch (e) {
            console.error("Error in getSelectedMembersData:", e);
            switchAccounts = [];
        }
    }

    return {
        member,
        switchAccounts,
    };
}
