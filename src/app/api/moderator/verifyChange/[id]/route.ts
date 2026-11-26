import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
import { applyHandleEditRelationship } from "./applyHandleEditRelationship";
import { applyHandleAddRelationship } from "./applyHandleAddRelationship";
import { applyHandleEditMember } from "./applyHandleEditMember";
import { handleEditRelationshipCase } from "./handleEditRelationshipCase";
import { handleAddRelationshipCase } from "./handleAddRelationshipCase";
import { handleEditMemberCase } from "./handleEditMemberCase";
// import { revalidatePath } from "next/cache";
import { bumpFamilyUpdateVersion } from "@/utils/syncUtils";
import { ApplyRequestError } from "./utils";

type RequestType = "Edit Member" | "Add Relationship" | "Edit Relationship";

function toMemberId(value: unknown): number {
  const id = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApplyRequestError("Stored request contains an invalid member id", 400);
  }
  return id;
}

/** Collects every member id (other than the edited member) that a stored request touches. */
function collectReferencedMemberIds(type: RequestType, details: any): number[] {
  const ids: number[] = [];
  const pushList = (list: unknown) => {
    if (list == null) return;
    if (!Array.isArray(list)) throw new ApplyRequestError("Stored request details are invalid", 400);
    for (const item of list) {
      ids.push(toMemberId(item && typeof item === 'object' ? (item as any).id : item));
    }
  };

  if (type === "Add Relationship") {
    if (details.partnerId != null) ids.push(toMemberId(details.partnerId));
    pushList(details.fatherOf);
    pushList(details.motherOf);
  } else if (type === "Edit Relationship") {
    if (details.deleteData?.partnerId) ids.push(toMemberId(details.deleteData.partnerId));
    if (details.hasPartner) ids.push(toMemberId(details.hasPartner));
    pushList(details.deleteData?.childrenId);
    pushList(details.childrenOrder);
  }

  return [...new Set(ids)];
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const requestId = parseInt(url.pathname.split('/').pop() || '');
    const token = request.cookies.get("token")?.value;

    // Validation checks
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (isNaN(requestId)) {
      return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
    }

    const decoded = await verifyToken(token);
    if (!decoded?.authId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Any logged-in user may view a change request, but only within their own family.
    // Approving (PUT) and rejecting (DELETE) still require Moderator access.
    // First fetch changeData separately (scoped to the user's family)
    const changeData = await prisma.requestDetails.findFirst({
      where: { id: requestId, authId: decoded.authId },
      select: {
        authId: true,
        type: true,
        details: true,
        memberId: true,
        createdAt: true,
      },
    });

    if (!changeData) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Then fetch member data
    const member = await prisma.member.findFirst({
      where: { id: changeData.memberId, authId: decoded.authId },
      select: {
        id: true,
        name: true,
        gender: true,
        phoneNumber: true,
        birthPlace: true,
        address: true,
        city: true,
        district: true,
        state: true,
        country: true,
        nickname: true,
        occupation: true,
        education: true,
        birthDate: true,
        birthMonth: true,
        birthYear: true,
        deceased: true,
        deathDate: true,
        deathMonth: true,
        deathYear: true,
        descendant: true,
        partnerId: true,
        fatherId: true,
        motherId: true,
        fatherOf: true,
        motherOf: true,
        additionalInfo: true,
        nonDescendantRelation: {
          select: {
            id: true,
            fatherName: true,
            motherName: true,
            siblingNames: true,
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (changeData?.type === "Edit Member") {
      return handleEditMemberCase(member, changeData);
    }

    if (changeData?.type === "Add Relationship") {
      return handleAddRelationshipCase(member, changeData);
    }

    if (changeData?.type === "Edit Relationship") {
      return handleEditRelationshipCase(member, changeData);
    }

    return NextResponse.json({ error: "Invalid request type" }, { status: 400 });

  } catch (error) {
    console.error("Error in GET request:", error);
    if (error instanceof Error) {
      if (error.name === 'JsonWebTokenError') {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(
      { error: "Failed to fetch data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const url = new URL(request.url);
  const requestId = parseInt(url.pathname.split('/').pop() || '', 10);
  const token = request.cookies.get("token")?.value;

  // Initial validation
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isNaN(requestId)) {
    return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
  }

  try {
    // Authentication
    const decoded = await verifyToken(token);
    const authId = decoded.authId;
    const userType = decoded.userType;

    if (!authId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    if (userType !== "Moderator") {
      return NextResponse.json({ error: "Access denied: Moderator access required" }, { status: 403 });
    }

    // The stored RequestDetails row is the source of truth; the request body is ignored
    // (the moderator UI has no way to edit a request before approving it).
    const result = await prisma.$transaction(
      async (tx) => {
        const stored = await tx.requestDetails.findFirst({
          where: { id: requestId, authId: authId },
          select: { type: true, details: true, memberId: true },
        });
        if (!stored) throw new ApplyRequestError("Request not found", 404);

        // Verify member exists and belongs to the lineage
        const member = await tx.member.findFirst({
          where: { id: stored.memberId, authId: authId },
          select: { id: true },
        });
        if (!member) throw new ApplyRequestError("Member not found", 404);

        let details: any;
        try {
          details = JSON.parse(stored.details || '{}');
        } catch {
          throw new ApplyRequestError("Stored request details are invalid", 400);
        }
        if (!details || typeof details !== 'object' || Array.isArray(details)) {
          throw new ApplyRequestError("Stored request details are invalid", 400);
        }

        const handlers: Record<RequestType, (data: any, tx: any) => Promise<any>> = {
          "Edit Member": applyHandleEditMember,
          "Add Relationship": applyHandleAddRelationship,
          "Edit Relationship": applyHandleEditRelationship
        };

        const handler = handlers[stored.type as RequestType];
        if (!handler) throw new ApplyRequestError("Invalid operation type", 400);

        // Prevent self-referential relationships
        if (details.partnerId != null && Number(details.partnerId) === stored.memberId) {
          throw new ApplyRequestError("Cannot set self as partner", 400);
        }

        // Every member referenced by the request must belong to the same family
        const referencedIds = collectReferencedMemberIds(stored.type as RequestType, details);
        if (referencedIds.length > 0) {
          const count = await tx.member.count({
            where: { id: { in: referencedIds }, authId: authId },
          });
          if (count !== referencedIds.length) {
            // 400 rather than 403: the moderator UI treats 403 as "logged out"
            throw new ApplyRequestError("One or more referenced members no longer exist or do not belong to this family", 400);
          }
        }

        const result = await handler(
          { memberId: stored.memberId, type: stored.type, formData: details },
          tx
        );

        if (result?.success !== true) {
          throw new ApplyRequestError(result?.message || "Failed to apply request", 409);
        }

        await tx.requestDetails.delete({ where: { id: requestId } });

        return result;
      },
      {
        timeout: 20000, // 20 seconds timeout to handle database load
      }
    );

    await bumpFamilyUpdateVersion(authId);

    // revalidatePath('/api/relatives');
    // revalidatePath('/api/calendar/[month]/[year]', 'page');
    // revalidatePath('/api/relatives/[id]', 'page');
    // revalidatePath('/tree');

    return NextResponse.json({
      ...result
    });

  } catch (error: any) {
    console.error("Error in PUT request:", error);

    if (error instanceof ApplyRequestError) {
      return NextResponse.json(
        { success: false, message: error.message, error: error.message },
        { status: error.status }
      );
    }

    // Handlers throw plain { success: false, message, error } objects for validation failures
    if (error && !(error instanceof Error) && error.success === false && error.message) {
      return NextResponse.json(
        { success: false, message: error.message, error: error.error || error.message },
        { status: 409 }
      );
    }

    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    if (error instanceof Error) {
      if (error.name === 'JsonWebTokenError') {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const url = new URL(request.url);
  const editDataId = parseInt(url.pathname.split('/').pop() || '', 10);
  const token = request.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  if (isNaN(editDataId)) {
    return NextResponse.json(
      { error: "Invalid request ID" },
      { status: 400 }
    );
  }

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;
    const userType = decoded.userType;

    if (!authId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    if (userType !== "Moderator") {
      return NextResponse.json({ error: "Access denied: Moderator access required" }, { status: 403 });
    }

    // Fetch the request with their relationships
    const requestData = await prisma.requestDetails.findFirst({
      where: {
        id: editDataId,
        authId: authId
      },
      select: {
        type: true
      },
    });

    // If the request doesn't exist, return an error
    if (!requestData) {
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    // Delete the request details (scoped to the moderator's family)
    const deleted = await prisma.requestDetails.deleteMany({
      where: { id: editDataId, authId: authId },
    });
    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    await bumpFamilyUpdateVersion(authId);

    // revalidatePath('/api/relatives');
    // revalidatePath('/api/calendar/[month]/[year]', 'page');
    // revalidatePath('/api/relatives/[id]', 'page');
    // revalidatePath('/tree');

    return NextResponse.json({
      success: true,
      message: `Rejected ${requestData.type}`
    });
  } catch (error: any) {
    console.error("Error deleting request:", error);

    // Handle token verification errors
    if (error instanceof Error && error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    if (error.code === "P2025") {
      // Prisma-specific error for "Record not found"
      return NextResponse.json(
        { error: "Request not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}