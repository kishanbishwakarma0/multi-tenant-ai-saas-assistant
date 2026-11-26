import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-org";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Missing entry id" }, { status: 400 });
    }

    const result = await prisma.knowledgeBase.deleteMany({
      where: {
        id,
        organizationId: user.organizationId,
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Knowledge entry not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Error deleting knowledge entry:", error);
    return NextResponse.json(
      { error: "Failed to delete knowledge entry." },
      { status: 500 }
    );
  }
}
