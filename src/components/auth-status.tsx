"use client";

import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function AuthStatus({ enabled }: { enabled: boolean }) {
  const session = authClient.useSession();

  if (!enabled) {
    return (
      <Button asChild variant="secondary">
        <Link href="/auth/setup">Auth setup</Link>
      </Button>
    );
  }

  if (session.isPending) {
    return (
      <Button disabled variant="secondary">
        <UserRound size={15} />
        Loading
      </Button>
    );
  }

  if (!session.data?.user) {
    return (
      <Button asChild variant="secondary">
        <Link href="/auth/sign-in">Sign in</Link>
      </Button>
    );
  }

  return (
    <Button
      onClick={async () => {
        await authClient.signOut();
        window.location.href = "/auth/sign-in";
      }}
      type="button"
      variant="secondary"
    >
      <LogOut size={15} />
      Sign out
    </Button>
  );
}
