"use client";

import Image from "next/image";
import type * as React from "react";

type AuthShellProps = {
  children: React.ReactNode;
  subtitle?: string;
  title: string;
};

export function AuthShell({ children, subtitle = "Clean tracking of your expenses", title }: AuthShellProps) {
  return (
    <main className="page-intro grid min-h-screen place-items-center bg-earth-100 px-4 py-10 text-ink-950 dark:bg-ink-950 dark:text-stone-50">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className="h-28 w-28 overflow-hidden rounded-4xl shadow-xl shadow-ink-950/10">
            <Image alt="Walletwise logo" height={112} src="/image/wisewallet.png" width={112} />
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold tracking-tight">Walletwise</p>
            <p className="mt-1 text-sm text-ink-500 dark:text-stone-400">{subtitle}</p>
          </div>
        </div>

        <section aria-label={title}>{children}</section>
      </div>
    </main>
  );
}
