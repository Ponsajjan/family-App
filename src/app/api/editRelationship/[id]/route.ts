import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/db";
import { verifyToken } from "@/utils/auth";
// import { revalidatePath } from "next/cache";
import { bumpFamilyUpdateVersion } from "@/utils/syncUtils";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const id = parseInt(url.pathname.split('/').pop() || '');
  const token = request.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!id) {
    return NextResponse.json({ error: "Member ID is required and should be a valid number." }, { status: 400 });
  }

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;

    if (!authId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const dbData: any = await prisma.member.findFirst({
      where: {
        id: id,
        authId: authId
      },
      select: {
        id: true,
        name: true,
        gender: true,
        verified: true,
        pendingVerification: {
          where: {
            type: "Edit Relationship"
          }
        },
        partner: {
          select: {
            id: true,
            name: true,
            verified: true,
          },
        },
        fatherOf: {
          select: {
            id: true,
            name: true,
            verified: true,
            order: true,
          },
          orderBy: { order: 'asc' }
        },
        motherOf: {
          select: {
            id: true,
            name: true,
            verified: true,
            order: true,
          },
          orderBy: { order: 'asc' }
        },
      },
    });

    const member = dbData;

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    // Get children values
    const children = member.fatherOf.length > 0 ? member.fatherOf : member.motherOf.length > 0 ? member.motherOf : [];

    // Sort children by order
    if (children && Array.isArray(children)) {
      children.sort((a, b) => a.order - b.order);
    }

    // Check if any member (main member, partner, or children) is verified
    const hasVerified =
      member.verified || // Check if the main member is verified
      (member.partner && member.partner.verified) || // Check if the partner is verified
      children.some((child: any) => child.verified); // Check if any child is verified

    // Format the data
    const data = {
      id: member.id,
      name: member.name,
      gender: member.gender,
      partner: member.partner,
      children: children,
      pendingVerification: member.pendingVerification?.length,
      hasVerified,
    };

    return NextResponse.json({ data });
  } catch (error) {
    console.error(error);
    if (error instanceof Error) {
      if (error.name === 'JsonWebTokenError') {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const url = new URL(request.url);
  const memberId = parseInt(url.pathname.split('/').pop() || '', 10);
  const token = request.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isNaN(memberId)) {
    return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
  }

  try {
    const decoded = await verifyToken(token);
    const authId = decoded.authId;

    if (!authId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { deleteData, hasPartner, childrenOrder } = await request.json();

    // Check if any of the members are verified
    const member = await prisma.member.findFirst({
      where: {
        id: memberId,
        authId: authId
      },
      select: {
        name: true,
        gender: true,
        verified: true,
        partner: {
          select: {
            id: true,
            verified: true,
          },
        },
        fatherOf: {
          select: {
            id: true,
            verified: true,
          },
        },
        motherOf: {
          select: {
            id: true,
            verified: true,
          },
        },
      },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Member not found" },
        { status: 404 }
      );
    }

    // Every referenced member (partner / children) must exist and belong to the same family
    if (
      (deleteData?.childrenId != null && !Array.isArray(deleteData.childrenId)) ||
      (childrenOrder != null && !Array.isArray(childrenOrder))
    ) {
      return NextResponse.json({ error: "Invalid relationship data" }, { status: 400 });
    }
    const referencedIds: unknown[] = [
      ...(deleteData?.partnerId ? [deleteData.partnerId] : []),
      ...(hasPartner ? [hasPartner] : []),
      ...(deleteData?.childrenId || []),
      ...((childrenOrder as any[] | undefined)?.map((c) => c?.id) || []),
    ];
    if (referencedIds.some((id) => !Number.isInteger(id) || (id as number) <= 0)) {
      return NextResponse.json({ error: "Invalid relationship data" }, { status: 400 });
    }
    const uniqueReferencedIds = [...new Set(referencedIds as number[])];
    if (uniqueReferencedIds.length > 0) {
      const sameFamilyCount = await prisma.member.count({
        where: { id: { in: uniqueReferencedIds }, authId: authId },
      });
      if (sameFamilyCount !== uniqueReferencedIds.length) {
        return NextResponse.json({ error: "Member not found" }, { status: 404 });
      }
    }

    // Check if any member (main member, partner, or children) is verified
    const hasVerified =
      member?.verified || // Check if the main member is verified
      member?.partner?.verified || // Check if the partner is verified
      member?.fatherOf.some((child) => child.verified) || // Check if any child in fatherOf is verified
      member?.motherOf.some((child) => child.verified); // Check if any child in motherOf is verified

    // Fetch partner details if partner is being removed to return in response
    let removedPartnerData = null;
    if (deleteData?.partnerId && member.partner?.id === deleteData.partnerId) {
      const partner = await prisma.member.findFirst({
        where: { id: deleteData.partnerId, authId: authId },
        select: { id: true, name: true }
      });
      if (partner) {
        removedPartnerData = partner;
      }
    }

    // If any verified members are found, add the update request to pending verification
    if (hasVerified) {
      await prisma.requestDetails.create({
        data: {
          authId: authId,
          type: "Edit Relationship", // Type of request
          details: JSON.stringify({ deleteData, hasPartner, childrenOrder }), // Store the update data as a JSON string
          memberId: memberId, // Associate the request with the main member
        },
      });

      await bumpFamilyUpdateVersion(authId);

      return NextResponse.json({
        success: true,
        isRequest: true,
        message: "Update request has been added for <b>verification</b>.",
        partnerRemoved: !!removedPartnerData,
        removedPartnerData,
      });
    }

    // If no verified members are involved, proceed with the update logic

    // Run all relationship mutations atomically so a failure partway through
    // (e.g. a stale child id in childrenOrder) can't leave children disconnected
    // without the rest of the change also applying.
    await prisma.$transaction(async (tx) => {
      const updatePromises: Promise<any>[] = [];

      // Handle partner removal (divorce)
      if (deleteData?.partnerId) {
        // Only clear the partnership if the given id is actually this member's partner
        if (member.partner?.id === deleteData.partnerId) {
          // Remove partner from member
          updatePromises.push(
            tx.member.updateMany({
              where: { id: deleteData.partnerId, authId: authId },
              data: { partnerId: null },
            }),
          );
          // Remove member from partner
          updatePromises.push(
            tx.member.updateMany({
              where: { id: memberId, authId: authId },
              data: { partnerId: null },
            }),
          );
        }

        // Standardised logic: If children are selected for removal.
        if (Array.isArray(deleteData?.childrenId) && deleteData.childrenId.length > 0) {
          const memberRemovedChildren: number[] = Array.from(new Set(deleteData.childrenId)); // Children removed from member

          // Remove specified children from MEMBER (member loses custody)
          if (memberRemovedChildren.length > 0) {
            updatePromises.push(
              tx.member.update({
                where: { id: memberId },
                data: {
                  fatherOf: {
                    disconnect: memberRemovedChildren.map((childId) => ({ id: childId })),
                  },
                  motherOf: {
                    disconnect: memberRemovedChildren.map((childId) => ({ id: childId })),
                  },
                },
              })
            );
          }
        }
      } else {
        // Handle children relations removal (NOT during divorce)
        if (Array.isArray(deleteData?.childrenId) && deleteData.childrenId.length > 0) {
          const removeChildRelation: number[] = Array.from(new Set(deleteData.childrenId)); // Deduplicate

          // Update the member's fatherOf and motherOf relationships (remove child from member)
          updatePromises.push(
            tx.member.update({
              where: { id: memberId },
              data: {
                fatherOf: { disconnect: removeChildRelation.map((childId) => ({ id: childId })), },
                motherOf: { disconnect: removeChildRelation.map((childId) => ({ id: childId })), },
              },
            })
          );

          // Update the partner's fatherOf and motherOf relationships (remove child from partner)
          if (hasPartner) {
            updatePromises.push(
              tx.member.update({
                where: { id: hasPartner },
                data: {
                  fatherOf: { disconnect: removeChildRelation.map((childId) => ({ id: childId })) },
                  motherOf: { disconnect: removeChildRelation.map((childId) => ({ id: childId })) },
                },
              })
            );
          }
        }
      }

      // Handle children order updates
      if (childrenOrder && Array.isArray(childrenOrder)) {
        updatePromises.push(
          ...childrenOrder.map((child, index) =>
            tx.member.updateMany({
              where: { id: child.id, authId: authId },
              data: { order: index + 1 },
            })
          )
        );
      }

      // Wait for all updates to complete
      await Promise.all(updatePromises);
    }, {
      timeout: 20000, // 20 seconds timeout to handle database load
    });
    await bumpFamilyUpdateVersion(authId);

    // revalidatePath('/api/relatives');
    // revalidatePath('/api/calendar/[month]/[year]', 'page');
    // revalidatePath('/api/relatives/[id]', 'page');
    // revalidatePath('/tree');

    return NextResponse.json({
      success: true,
      message: "Member updated successfully",
      partnerRemoved: !!removedPartnerData,
      removedPartnerData,
    });
  } catch (error: any) {
    console.error("Error updating member:", error);

    // Handle token verification errors
    if (error instanceof Error && error.name === "JsonWebTokenError") {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Handle specific Prisma error codes
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}