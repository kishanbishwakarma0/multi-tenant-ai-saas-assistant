import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { prisma } from "@/lib/prisma";
import { OnboardingForm } from "@/components/onboarding-form";

async function OnboardingContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const existingUser = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    select: { id: true },
  });

  if (existingUser) {
    redirect("/dashboard");
  }

  return <OnboardingForm />;
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div>
            <span className="text-base font-semibold tracking-tight">
              AI Business Assistant
            </span>
          </div>
          <Suspense fallback={<div className="size-8" />}>
            <UserButton />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight">
            Set up your business
          </h1>
          <p className="text-muted-foreground">
            Configure your organization profile, working hours, and starter
            services to launch your dashboard.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-xl border bg-background p-8 text-sm text-muted-foreground">
              Loading onboarding workspace...
            </div>
          }
        >
          <OnboardingContent />
        </Suspense>
      </main>
    </div>
  );
}
