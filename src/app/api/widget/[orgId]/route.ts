import { prisma } from "@/lib/prisma";
import { corsOptionsResponse, withCorsJson } from "@/lib/cors";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orgId: string }> }
) {
  try {
    const { orgId } = await params;
    const trimmedOrgId = orgId?.trim();

    if (!trimmedOrgId) {
      return withCorsJson(
        { error: "Organization ID is required." },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findUnique({
      where: { id: trimmedOrgId },
      select: {
        id: true,
        name: true,
        category: true,
        widgetColor: true,
        welcomeMessage: true,
      },
    });

    if (!organization) {
      return withCorsJson(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    return withCorsJson(organization);
  } catch (error) {
    console.error("Error fetching widget config:", error);
    return withCorsJson(
      { error: "Failed to load widget configuration." },
      { status: 500 }
    );
  }
}
