import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";
import { WidgetSettingsClient } from "@/components/widget-settings-client";

async function WidgetSettingsContent() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          widgetColor: true,
          welcomeMessage: true,
        },
      },
    },
  });

  if (!user) {
    redirect("/onboarding");
  }

  const { organization } = user;

  return (
    <div className="space-y-6 pb-20">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Widget Settings</h1>
        <p className="text-muted-foreground">
          Customize your white-label chat widget for {organization.name}, copy
          the embed script, and test the live preview.
        </p>
      </div>

      <WidgetSettingsClient
        organizationId={organization.id}
        organizationName={organization.name}
        initialColor={organization.widgetColor}
        initialWelcomeMessage={organization.welcomeMessage}
      />
    </div>
  );
}

export default function WidgetSettingsPage() {
  return (
    <DashboardShell>
      <Suspense
        fallback={
          <div className="rounded-xl border bg-background p-8 text-sm text-muted-foreground">
            Loading widget settings...
          </div>
        }
      >
        <WidgetSettingsContent />
      </Suspense>
    </DashboardShell>
  );
}
