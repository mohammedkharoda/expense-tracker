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

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

type SignInMethod = "password" | "magic-link" | "email-otp";
type MagicLinkSignIn = (input: {
  email: string;
  callbackURL: string;
  fetchOptions: { throw: true };
}) => Promise<unknown>;

function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return "Authentication failed.";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [signInMethod, setSignInMethod] = useState<SignInMethod>("password");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isSignUp = mode === "sign-up";
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

  function clearStatus() {
    setError(null);
    setSuccess(null);
  }

  function startAuthAction(action: string, task: () => Promise<void>) {
    clearStatus();
    setActiveAction(action);

    startTransition(async () => {
      try {
        await task();
      } catch (caughtError) {
        setError(getAuthErrorMessage(caughtError));
      } finally {
        setActiveAction(null);
      }
    });
  }

  function handleMethodChange(method: SignInMethod) {
    setSignInMethod(method);
    setOtpSent(false);
    setOtpEmail("");
    clearStatus();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();

    startAuthAction(isSignUp ? "sign-up" : "password", async () => {
      if (isSignUp) {
        await authClient.signUp.email({
          email,
          password,
          name,
          callbackURL: callbackUrl,
          fetchOptions: { throw: true },
        });
      } else {
        await authClient.signIn.email({
          email,
          password,
          callbackURL: callbackUrl,
          fetchOptions: { throw: true },
        });
      }

      router.replace(callbackUrl);
      router.refresh();
    });
  }

  function handleMagicLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    startAuthAction("magic-link", async () => {
      const magicLinkSignIn = (authClient.signIn as typeof authClient.signIn & { magicLink: MagicLinkSignIn }).magicLink;
      await magicLinkSignIn({
        email,
        callbackURL: callbackUrl,
        fetchOptions: { throw: true },
      });

      setSuccess(`Magic link sent to ${email}. Open the email and tap the sign-in link.`);
    });
  }

  function handleSendOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    startAuthAction("otp-send", async () => {
      await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
        fetchOptions: { throw: true },
      });

      setOtpEmail(email);
      setOtpSent(true);
      setSuccess(`A 6-digit code was sent to ${email}.`);
    });
  }

  function handleVerifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const otp = String(formData.get("otp") ?? "").trim();

    startAuthAction("otp-verify", async () => {
      await authClient.signIn.emailOtp({
        email: otpEmail,
        otp,
        fetchOptions: { throw: true },
      });

      router.replace(callbackUrl);
      router.refresh();
    });
  }

  return (
    <AuthShell title={isSignUp ? "Create account" : "Sign in"}>
      <Card>
        <CardHeader>
          <CardTitle>{isSignUp ? "Create account" : "Sign in"}</CardTitle>
        </CardHeader>
        <CardContent>
          {!isSignUp ? (
            <div className="mb-4 grid grid-cols-3 gap-2">
              <Button
                className="w-full"
                disabled={isPending}
                onClick={() => handleMethodChange("password")}
                size="sm"
                type="button"
                variant={signInMethod === "password" ? "default" : "secondary"}
              >
                Password
              </Button>
              <Button
                className="w-full"
                disabled={isPending}
                onClick={() => handleMethodChange("magic-link")}
                size="sm"
                type="button"
                variant={signInMethod === "magic-link" ? "default" : "secondary"}
              >
                Magic link
              </Button>
              <Button
                className="w-full"
                disabled={isPending}
                onClick={() => handleMethodChange("email-otp")}
                size="sm"
                type="button"
                variant={signInMethod === "email-otp" ? "default" : "secondary"}
              >
                Email code
              </Button>
            </div>
          ) : null}

          {isSignUp || signInMethod === "password" ? (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              {isSignUp ? (
                <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                  Name
                  <input className="form-control" name="name" placeholder="Your name" required />
                </label>
              ) : null}
              <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                Email
                <input className="form-control" name="email" placeholder="you@example.com" required type="email" />
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                Password
                <input className="form-control" minLength={8} name="password" placeholder="At least 8 characters" required type="password" />
              </label>

              {!isSignUp ? (
                <div className="flex items-center justify-end text-sm">
                  <Link className="font-medium text-sage-600 hover:underline dark:text-moss-100" href={`/auth/reset-password?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
                    Forgot password?
                  </Link>
                </div>
              ) : null}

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
                {isPending && activeAction === (isSignUp ? "sign-up" : "password") ? <Loader2 className="animate-spin" size={17} /> : null}
                {isSignUp ? "Create account" : "Sign in"}
              </Button>
            </form>
          ) : null}

          {!isSignUp && signInMethod === "magic-link" ? (
            <form className="grid gap-4" onSubmit={handleMagicLink}>
              <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                Email
                <input className="form-control" name="email" placeholder="you@example.com" required type="email" />
              </label>

              <p className="text-sm text-ink-500 dark:text-stone-400">We&apos;ll email you a secure sign-in link so you can log in without your password.</p>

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
                {isPending && activeAction === "magic-link" ? <Loader2 className="animate-spin" size={17} /> : null}
                Email me a magic link
              </Button>
            </form>
          ) : null}

          {!isSignUp && signInMethod === "email-otp" ? (
            <div className="grid gap-4">
              {!otpSent ? (
                <form className="grid gap-4" onSubmit={handleSendOtp}>
                  <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                    Email
                    <input className="form-control" name="email" placeholder="you@example.com" required type="email" />
                  </label>

                  <p className="text-sm text-ink-500 dark:text-stone-400">We&apos;ll send a one-time code to your email so you can sign in without your password.</p>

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
                    {isPending && activeAction === "otp-send" ? <Loader2 className="animate-spin" size={17} /> : null}
                    Send code
                  </Button>
                </form>
              ) : (
                <form className="grid gap-4" onSubmit={handleVerifyOtp}>
                  <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
                    Verification code
                    <input className="form-control" inputMode="numeric" maxLength={6} name="otp" pattern="[0-9]{6}" placeholder="Enter the 6-digit code" required />
                  </label>

                  <p className="text-sm text-ink-500 dark:text-stone-400">Enter the code sent to <span className="font-medium text-ink-700 dark:text-stone-200">{otpEmail}</span>.</p>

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

                  <div className="flex gap-2">
                    <Button disabled={isPending} type="submit">
                      {isPending && activeAction === "otp-verify" ? <Loader2 className="animate-spin" size={17} /> : null}
                      Verify code
                    </Button>
                    <Button
                      disabled={isPending}
                      onClick={() => {
                        setOtpSent(false);
                        setSuccess(null);
                        setError(null);
                      }}
                      type="button"
                      variant="secondary"
                    >
                      Use another email
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ) : null}

          <p className="mt-5 text-center text-sm text-ink-500 dark:text-stone-400">
            {isSignUp ? "Already have an account?" : "New to Walletwise?"}{" "}
            <Link
              className="font-medium text-sage-600 dark:text-moss-100"
              href={`${isSignUp ? "/auth/sign-in" : "/auth/sign-up"}?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            >
              {isSignUp ? "Sign in" : "Create one"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
