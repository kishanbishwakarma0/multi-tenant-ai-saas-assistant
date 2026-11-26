import { Suspense } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { DashboardNav } from "@/components/dashboard-nav";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link
              href="/dashboard"
              className="text-base font-semibold tracking-tight"
            >
              AI Business Assistant
            </Link>
            <Suspense fallback={<div className="h-8 w-64" />}>
              <DashboardNav />
            </Suspense>
          </div>
          <Suspense fallback={<div className="size-8" />}>
            <UserButton />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
