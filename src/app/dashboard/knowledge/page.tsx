import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";
import { KnowledgeManager } from "@/components/knowledge-manager";

async function KnowledgeContent() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    select: {
      organizationId: true,
      organization: {
        select: { name: true },
      },
    },
  });

  if (!user) {
    redirect("/onboarding");
  }

  const entries = await prisma.knowledgeBase.findMany({
    where: { organizationId: user.organizationId },
    select: { id: true, content: true },
    orderBy: { id: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Knowledge Base</h1>
        <p className="text-muted-foreground">
          Train {user.organization.name}&apos;s AI assistant with FAQs,
          policies, and helpful business details.
        </p>
      </div>

      <KnowledgeManager initialEntries={entries} />
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <DashboardShell>
      <Suspense
        fallback={
          <div className="rounded-xl border bg-background p-8 text-sm text-muted-foreground">
            Loading knowledge base...
          </div>
        }
      >
        <KnowledgeContent />
      </Suspense>
    </DashboardShell>
  );
}
