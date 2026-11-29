import prisma from "@/db/db";
import { fetchPrioritizedMembers, memberSearchContains } from "./searchUtils";

interface Member {
    id: number;
    name: string;
    nickname?: string | null;
    gender: string;
    verified?: boolean | null;
    birthYear?: number | null;
    father?: { name: string } | null;
    mother?: { name: string } | null;
    partner?: { name: string } | null;
}

interface LetterHeader {
    id: string;
    name: string;
    gender: "Letter";
    father: null;
    mother: null;
    partner: null;
}

export type MemberListForType = "selectMember" | "selectPartner" | "selectChildren" | "editRelationship" | "editMember";

export const MEMBER_LIST_FOR_TYPES: MemberListForType[] = [
    "selectMember",
    "selectPartner",
    "selectChildren",
    "editRelationship",
    "editMember",
];

export async function fetchMemberListData(
    authId: number,
    mainMemberId: number,
    options: {
        forType: MemberListForType;
        gender: string | null;
        descendant: string | null;
        showCousin: boolean;
        excludeId: number[];
        searchQuery: string | undefined;
        page: number;
        limit: number;
        lastLetterId?: string;
        /** Only list verified members (e.g. the family tree, which only shows verified people) */
        verifiedOnly?: boolean;
    }
): Promise<{ data: Array<Member | LetterHeader>; totalCount: number }> {
    const { forType, gender, descendant, showCousin, excludeId, searchQuery, page, limit, lastLetterId = "", verifiedOnly = false } = options;

    // Calculate skip with one extra item for letter detection
    const baseSkip = (page - 1) * limit;
    const skip = page === 1 ? baseSkip : baseSkip - 1;
    const take = page === 1 ? limit : limit + 1;

    let memberList: Member[] = [];
    const groupedData: Array<Member | LetterHeader> = [];

    // `name` is intentionally left out of `baseWhere` — fetchPrioritizedMembers
    // applies the search filter itself so it can paginate across the priority groups.
    const baseWhere: any = {
        authId: authId,
        ...(verifiedOnly && { verified: true }),
    };

    // id tiebreaker keeps offset pagination stable when names are equal
    const orderBy = [{ name: "asc" }, { id: "asc" }];

    // One filter object per list type, shared by findMany and count so totals match the rows.
    let filterWhere: any;
    let select: any;

    switch (forType) {
        case "selectMember":
        case "editMember":
            filterWhere = { ...baseWhere };
            select = {
                id: true,
                name: true,
                nickname: true,
                gender: true,
                father: { select: { name: true } },
                mother: { select: { name: true } },
                partner: { select: { name: true } },
            };
            break;

        case "selectPartner":
            filterWhere = {
                ...baseWhere,
                gender: gender === "Male" ? "Female" : gender === "Female" ? "Male" : undefined,
                partnerId: null,
                id: { notIn: excludeId },
                descendant: descendant === 'true' ? showCousin : true,
            };
            select = {
                id: true,
                name: true,
                nickname: true,
                gender: true,
                birthYear: true,
                father: { select: { name: true } },
                mother: { select: { name: true } },
            };
            break;

        case "selectChildren":
            filterWhere = {
                ...baseWhere,
                id: { notIn: [...excludeId, mainMemberId] },
                fatherId: null,
                motherId: null,
                descendant: true,
            };
            select = {
                id: true,
                name: true,
                nickname: true,
                gender: true,
                verified: true,
                birthYear: true,
                partner: { select: { name: true } },
            };
            break;

        case "editRelationship":
            filterWhere = {
                ...baseWhere,
                OR: [
                    { fatherOf: { some: {} } },
                    { motherOf: { some: {} } },
                    { partnerId: { not: null } },
                ],
            };
            select = {
                id: true,
                name: true,
                nickname: true,
                gender: true,
                birthYear: true,
                father: { select: { name: true } },
                mother: { select: { name: true } },
                partner: { select: { name: true } },
            };
            break;
    }

    if (filterWhere) {
        memberList = await fetchPrioritizedMembers<Member>(
            filterWhere,
            select,
            orderBy,
            searchQuery,
            skip,
            take,
        );
    }

    // Total count with the same filters
    const countWhere: any = searchQuery
        ? { AND: [filterWhere ?? baseWhere, memberSearchContains(searchQuery)] }
        : (filterWhere ?? baseWhere);

    const totalCount = await prisma.member.count({ where: countWhere });

    // Process the data to add letter headers
    let previousFirstLetter = lastLetterId;

    // For pages after the first, we need to check against the previous item
    if (page > 1 && memberList.length > 0) {
        const previousItem = memberList.shift(); // Remove the extra item
        previousFirstLetter = previousItem!.name.charAt(0).toUpperCase();
    }

    memberList.forEach((member) => {
        const firstLetter = member.name.charAt(0).toUpperCase();

        // Add letter header if the letter changed. Search results are ordered into
        // "starts with" vs. "contains" priority groups, so the same letter can recur
        // non-contiguously — the header id is scoped to the member that follows it so
        // repeated letters still get distinct React keys on the client.
        if (firstLetter !== previousFirstLetter) {
            groupedData.push({
                id: `${firstLetter}-${member.id}`,
                name: firstLetter,
                gender: "Letter",
                father: null,
                mother: null,
                partner: null,
            });
            previousFirstLetter = firstLetter;
        }

        groupedData.push(member);
    });

    return {
        data: groupedData,
        totalCount,
    };
}
