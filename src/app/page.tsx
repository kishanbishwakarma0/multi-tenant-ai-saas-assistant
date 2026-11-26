import { Suspense } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Code2,
  Database,
  Palette,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function HeaderAuthActions() {
  return (
    <div className="flex items-center gap-2.5">
      <Show when="signed-out">
        <Link
          href="/sign-in"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Sign in
        </Link>
        <Link href="/sign-up" className={buttonVariants({ size: "sm" })}>
          Get Started
        </Link>
      </Show>
      <Show when="signed-in">
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Dashboard
        </Link>
        <UserButton />
      </Show>
    </div>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Configure Your Business",
    description:
      "Sign up in seconds and add your business category, working hours, welcome greeting, and service catalog.",
  },
  {
    step: "02",
    title: "Add Your Knowledge Base",
    description:
      "Paste FAQs, policies, and pricing notes. Content is automatically chunked and indexed with Gemini embeddings.",
  },
  {
    step: "03",
    title: "Embed & Auto-Book 24/7",
    description:
      "Drop a single script tag onto your website to answer customer questions and book appointments automatically.",
  },
] as const;

const FEATURES = [
  {
    icon: Database,
    title: "Multi-Tenant RAG",
    description:
      "Every business gets isolated knowledge retrieval backed by Supabase pgvector and Gemini text-embedding-004.",
    highlights: [
      "Top-3 semantic chunk retrieval per query",
      "Strict organizationId tenant isolation",
      "Instant updates from your dashboard",
    ],
  },
  {
    icon: CalendarCheck,
    title: "Auto-Booking AI",
    description:
      "Powered by Gemini 2.5 Flash function calling to check real-time slot availability and create confirmed bookings.",
    highlights: [
      "Respects business working hours & durations",
      "Prevents double-booked appointments",
      "Syncs directly to your dashboard",
    ],
  },
  {
    icon: Palette,
    title: "White-Label Widget",
    description:
      "Self-contained Shadow DOM script that matches your brand colors and embeds cleanly on any website.",
    highlights: [
      "One-line CORS-enabled script tag",
      "Custom brand color & welcome greeting",
      "Works on HTML, React, WordPress & Shopify",
    ],
  },
] as const;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-semibold tracking-tight"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Bot className="size-4" />
              </span>
              <span>AI Business Assistant</span>
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
            >
              <a
                href="#how-it-works"
                className="transition-colors hover:text-foreground"
              >
                How It Works
              </a>
              <a
                href="#features"
                className="transition-colors hover:text-foreground"
              >
                Features
              </a>
            </nav>
          </div>

          <Suspense fallback={<div className="h-8 w-36" />}>
            <HeaderAuthActions />
          </Suspense>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b bg-gradient-to-b from-muted/40 via-background to-background">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div className="space-y-6">
              <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                <Sparkles className="size-3.5 text-primary" />
                Built for Clinics, Salons, Coaches &amp; Retail
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Turn Website Visitors Into Booked Appointments — 24/7
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Deploy a white-label AI receptionist trained on your business
                FAQs and connected to your live schedule. Answer customer
                questions accurately and book appointments automatically with one
                line of code.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/sign-up"
                  className={buttonVariants({ size: "lg" })}
                >
                  Start Free Setup
                  <ArrowRight className="ml-2 size-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Open Dashboard
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  5-minute onboarding
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  Isolated pgvector RAG
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  Single-line embed script
                </span>
              </div>
            </div>

            {/* Interactive Preview Mockup */}
            <Card className="overflow-hidden border shadow-xl">
              <div className="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-white/15">
                    <Bot className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">
                      Horizon Wellness Clinic
                    </p>
                    <p className="text-xs opacity-80">AI Receptionist • Live</p>
                  </div>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-white/15 text-white hover:bg-white/20"
                >
                  Widget Preview
                </Badge>
              </div>

              <CardContent className="space-y-3 bg-muted/20 p-5 text-sm">
                <div className="max-w-[85%] rounded-2xl rounded-bl-sm border bg-background px-3.5 py-2.5 shadow-xs">
                  Hello! Welcome to Horizon Wellness Clinic. How can I help you
                  today?
                </div>

                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-primary-foreground">
                  Do you have free parking, and can I book a Consultation
                  tomorrow at 10:30 AM?
                </div>

                <div className="max-w-[90%] space-y-2 rounded-2xl rounded-bl-sm border bg-background px-3.5 py-3 shadow-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      KnowledgeBase RAG
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      checkAvailableSlots
                    </Badge>
                  </div>
                  <p className="leading-relaxed">
                    Yes! We offer free 2-hour street parking in front of Suite
                    200. Tomorrow at 10:30 AM is open for an Initial
                    Consultation (30 min, $50). What is your name and phone
                    number to confirm?
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs text-muted-foreground">
                  <Code2 className="size-3.5 shrink-0 text-primary" />
                  <code className="truncate font-mono">
                    &lt;script src=&quot;.../widget.js&quot;
                    data-org-id=&quot;org_...&quot; async&gt;&lt;/script&gt;
                  </code>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-b bg-muted/20 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                How It Works
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Launch your AI receptionist in three simple steps
              </h2>
              <p className="mt-3 text-muted-foreground">
                No complex prompt engineering or custom backend needed.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <Card key={item.step} className="relative bg-background">
                  <CardHeader>
                    <span className="text-3xl font-bold text-primary/25">
                      {item.step}
                    </span>
                    <CardTitle className="pt-2 text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm leading-relaxed">
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Features
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to automate customer booking
              </h2>
              <p className="mt-3 text-muted-foreground">
                Built from the ground up as a multi-tenant AI SaaS with
                semantic search, live availability checks, and brandable embeds.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description, highlights }) => (
                <Card key={title} className="flex flex-col">
                  <CardHeader>
                    <div className="mb-2 inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </div>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription className="leading-relaxed">
                      {description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto">
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {highlights.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t bg-muted/30 py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">
              Ready to put your front desk on autopilot?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Create your business workspace, upload your FAQs, and embed your
              white-label assistant in minutes.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                Create Free Account
                <ArrowRight className="ml-2 size-4" />
              </Link>
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>AI Business Assistant • Multi-Tenant RAG &amp; Booking SaaS</span>
          <div className="flex items-center gap-4">
            <Link href="/sign-up" className="hover:text-foreground">
              Sign up
            </Link>
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
