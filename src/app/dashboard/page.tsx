import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { CalendarDays, Clock, Phone, Sparkles, BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardShell } from "@/components/dashboard-shell";
import { TestChatPanel } from "@/components/test-chat-panel";
import {
  DAYS_OF_WEEK,
  type WorkingHours,
} from "@/lib/validators/onboarding";

function formatAppointmentDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

async function DashboardContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    include: {
      organization: {
        include: {
          services: {
            orderBy: { name: "asc" },
          },
          appointments: {
            orderBy: { date: "desc" },
            take: 10,
            include: {
              service: {
                select: {
                  name: true,
                  durationMinutes: true,
                },
              },
            },
          },
          _count: {
            select: {
              appointments: true,
              knowledgeBases: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    redirect("/onboarding");
  }

  const { organization } = user;
  const workingHours = organization.workingHours as WorkingHours | null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight">
              {organization.name}
            </h1>
            <Badge variant="secondary">{organization.category}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Signed in as {user.email} ({user.role})
          </p>
        </div>

        <Link
          href="/dashboard/knowledge"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <BookOpen className="mr-1.5 size-4" />
          Manage Knowledge Base
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Services</CardDescription>
            <CardTitle className="text-2xl">
              {organization.services.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Appointments</CardDescription>
            <CardTitle className="text-2xl">
              {organization._count.appointments}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Knowledge Chunks</CardDescription>
            <CardTitle className="text-2xl">
              {organization._count.knowledgeBases}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" />
                <CardTitle>Recent Appointments</CardTitle>
              </div>
              <CardDescription>
                Latest bookings captured by your AI assistant.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {organization.appointments.length > 0 ? (
                <div className="divide-y rounded-lg border">
                  {organization.appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex flex-col gap-1.5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {appt.customerName}
                          </span>
                          <Badge variant="outline" className="text-[11px]">
                            {appt.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {appt.service.name} ({appt.service.durationMinutes}{" "}
                          min)
                        </p>
                      </div>

                      <div className="text-xs text-muted-foreground sm:text-right">
                        <p className="font-medium text-foreground">
                          {formatAppointmentDate(appt.date)} UTC
                        </p>
                        <p className="inline-flex items-center gap-1">
                          <Phone className="size-3" />
                          {appt.customerPhone}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No appointments booked yet. Try booking one in the test chat!
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <CardTitle>Services</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {organization.services.length > 0 ? (
                <div className="divide-y rounded-lg border">
                  {organization.services.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between px-4 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {service.durationMinutes} min
                        </p>
                      </div>
                      <span className="font-semibold">
                        ${Number(service.price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No services configured.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-primary" />
                <CardTitle>Working Hours</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {workingHours ? (
                <dl className="space-y-1.5 text-sm">
                  {DAYS_OF_WEEK.map(({ key, label }) => {
                    const slot = workingHours[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between border-b pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <dt className="font-medium">{label}</dt>
                        <dd className="text-muted-foreground">
                          {slot?.enabled
                            ? `${slot.open} – ${slot.close}`
                            : "Closed"}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No working hours configured.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <TestChatPanel
          organizationId={organization.id}
          organizationName={organization.name}
          welcomeMessage={organization.welcomeMessage}
          widgetColor={organization.widgetColor}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell>
      <Suspense
        fallback={
          <div className="rounded-xl border bg-background p-8 text-sm text-muted-foreground">
            Loading dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </DashboardShell>
  );
}
