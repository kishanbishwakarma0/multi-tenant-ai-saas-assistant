import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { validateOnboardingPayload } from "@/lib/validators/onboarding";

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clerkUser = await currentUser();
    const email =
      clerkUser?.emailAddresses.find(
        (addr) => addr.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ?? clerkUser?.emailAddresses[0]?.emailAddress;

    if (!email) {
      return NextResponse.json(
        { error: "Unable to resolve your account email address." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: { id: true, organizationId: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { redirectTo: "/dashboard" },
        { status: 200 }
      );
    }

    const body = await request.json();
    const validation = validateOnboardingPayload(body);

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { name, category, workingHours, welcomeMessage, services } =
      validation.data;

    const created = await prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name,
          category,
          workingHours: workingHours as unknown as Prisma.InputJsonValue,
          welcomeMessage,
        },
      });

      const user = await tx.user.create({
        data: {
          clerkUserId: userId,
          email,
          role: "OWNER",
          organizationId: organization.id,
        },
      });

      await tx.service.createMany({
        data: services.map((service) => ({
          name: service.name,
          durationMinutes: service.durationMinutes,
          price: service.price,
          organizationId: organization.id,
        })),
      });

      return { organizationId: organization.id, userId: user.id };
    });

    return NextResponse.json(
      { ...created, redirectTo: "/dashboard" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Onboarding submission error:", error);
    return NextResponse.json(
      { error: "Failed to save your business setup. Please try again." },
      { status: 500 }
    );
  }
}
