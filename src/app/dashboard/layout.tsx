import { DashboardShell } from "@/components/expense-app";
import { isAuthConfigured } from "@/lib/auth/server";
import type * as React from "react";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authEnabled = isAuthConfigured();

  return <DashboardShell authEnabled={authEnabled}>{children}</DashboardShell>;
}
