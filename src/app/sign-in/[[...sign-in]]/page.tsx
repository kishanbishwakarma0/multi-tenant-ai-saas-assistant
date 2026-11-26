import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading sign-in...</div>}>
        <SignIn fallbackRedirectUrl="/dashboard" />
      </Suspense>
    </main>
  );
}
