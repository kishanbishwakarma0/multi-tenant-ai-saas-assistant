import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading sign-up...</div>}>
        <SignUp fallbackRedirectUrl="/onboarding" />
      </Suspense>
    </main>
  );
}
