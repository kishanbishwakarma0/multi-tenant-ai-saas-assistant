import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-org";
import { prisma } from "@/lib/prisma";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      widgetColor?: unknown;
      welcomeMessage?: unknown;
    };

    const widgetColor =
      typeof body.widgetColor === "string" ? body.widgetColor.trim() : "";
    const welcomeMessage =
      typeof body.welcomeMessage === "string" ? body.welcomeMessage.trim() : "";

    if (!HEX_COLOR_PATTERN.test(widgetColor)) {
      return NextResponse.json(
        { error: "Please provide a valid 6-digit hex color (e.g. #0f172a)." },
        { status: 400 }
      );
    }

    if (welcomeMessage.length < 5) {
      return NextResponse.json(
        { error: "Welcome message must be at least 5 characters." },
        { status: 400 }
      );
    }

    const updated = await prisma.organization.update({
      where: { id: user.organizationId },
      data: {
        widgetColor,
        welcomeMessage,
      },
      select: {
        id: true,
        widgetColor: true,
        welcomeMessage: true,
      },
    });

    return NextResponse.json({ organization: updated });
  } catch (error) {
    console.error("Error updating widget settings:", error);
    return NextResponse.json(
      { error: "Failed to save widget settings." },
      { status: 500 }
    );
  }
}
