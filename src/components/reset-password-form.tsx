"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type * as React from "react";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth/client";

function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const token = searchParams.get("token");
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const hasValidToken = Boolean(token) && token !== "INVALID_TOKEN";

  function handleRequestReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    startTransition(async () => {
      try {
        await authClient.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/auth/reset-password?callbackUrl=${encodeURIComponent(callbackUrl)}`,
          fetchOptions: { throw: true },
        });

        setSuccess("Password reset link sent. Check your email to continue.");
      } catch (caughtError) {
        setError(getAuthErrorMessage(caughtError));
      }
    });
  }

  function handleResetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    startTransition(async () => {
      try {
        await authClient.resetPassword({
          newPassword,
          token: token ?? undefined,
          fetchOptions: { throw: true },
        });

        router.replace(`/auth/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        router.refresh();
      } catch (caughtError) {
        setError(getAuthErrorMessage(caughtError));
      }
    });
  }

  return (
    <AuthShell subtitle={hasValidToken ? "Create a new password to get back into your account" : "Send yourself a secure reset link"} title="Reset password">
      <Card>
        <CardHeader>
          <CardTitle>{hasValidToken ? "Choose a new password" : "Forgot password"}</CardTitle>
        </CardHeader>
        <CardContent>
          {token === "INVALID_TOKEN" ? (
            <div className="mb-4 rounded-md border border-clay-100 bg-clay-50 px-3 py-2 text-sm text-clay-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-clay-100">
              This reset link is invalid or expired. Request a new one below.
            </div>
          ) : null}

          <form className="grid gap-4" onSubmit={hasValidToken ? handleResetPassword : handleRequestReset}>
            {hasValidToken ? (
              <>
                <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                  New password
                  <input className="form-control" minLength={8} name="newPassword" placeholder="At least 8 characters" required type="password" />
                </label>
                <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                  Confirm password
                  <input className="form-control" minLength={8} name="confirmPassword" placeholder="Repeat your new password" required type="password" />
                </label>
              </>
            ) : (
              <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                Email
                <input className="form-control" name="email" placeholder="you@example.com" required type="email" />
              </label>
            )}

            {error ? (
              <div className="rounded-md border border-clay-100 bg-clay-50 px-3 py-2 text-sm text-clay-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-clay-100">
                {error}
              </div>
            ) : null}

            {success ? (
              <div className="rounded-md border border-sage-200 bg-moss-50 px-3 py-2 text-sm text-sage-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-moss-100">
                {success}
              </div>
            ) : null}

            <Button disabled={isPending} type="submit">
              {isPending ? <Loader2 className="animate-spin" size={17} /> : null}
              {hasValidToken ? "Update password" : "Send reset link"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-500 dark:text-stone-400">
            Remembered it?{" "}
            <Link className="font-medium text-sage-600 dark:text-moss-100" href={`/auth/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
              Go back to sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
