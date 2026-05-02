"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { currencies } from "@/utils/currency";
import type { CurrencyCode } from "@/utils/currency";
import { useDashboardStore } from "@/store/dashboard";
import { authClient } from "@/lib/auth/client";

export function SettingsPage() {
  const { currency, darkMode, isAuthorized, setCurrency, setDarkMode } = useDashboardStore();
  const session = authClient.useSession();
  const [isSaving, setIsSaving] = useState(false);

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthorized || !session.data?.user) return;

    const formData = new FormData(event.currentTarget);
    const trimmedName = String(formData.get("name") ?? "").trim();
    const trimmedEmail = String(formData.get("email") ?? "").trim();
    const nextCurrency = String(formData.get("currency") ?? currency) as CurrencyCode;
    if (trimmedName.length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      toast.error("Enter a valid email address.");
      return;
    }

    try {
      setIsSaving(true);

      if (trimmedName !== session.data.user.name) {
        const updateNameResponse = await authClient.updateUser({ name: trimmedName });
        if (updateNameResponse.error) throw new Error(updateNameResponse.error.message ?? "Failed to update name");
      }

      if (nextCurrency !== currency || trimmedName !== session.data.user.name) {
        const profileResponse = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmedName,
            defaultCurrency: nextCurrency,
          }),
        });

        if (!profileResponse.ok) {
          throw new Error("Failed to update profile");
        }
      }

      if (trimmedEmail !== session.data.user.email) {
        const emailResponse = await authClient.changeEmail({
          newEmail: trimmedEmail,
          callbackURL: typeof window !== "undefined" ? `${window.location.origin}/dashboard/settings` : "/dashboard/settings",
        });
        if (emailResponse.error) throw new Error(emailResponse.error.message ?? "Failed to update email");
        toast.success("Verification email sent to your new address.");
      } else {
        toast.success("Profile updated");
      }

      if (nextCurrency !== currency) {
        setCurrency(nextCurrency);
      }

      await session.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <CardHeader className="flex-col items-stretch gap-6 border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.16),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(250,243,255,0.86))] p-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.18),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <div>
            <div className="inline-flex rounded-full border border-violet-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
              Preferences
            </div>
            <CardTitle className="mt-4 text-[1.7rem] tracking-tight">Settings</CardTitle>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500 dark:text-stone-400">
              Adjust the dashboard basics so amounts, visuals, and the overall feel match the way you like to work.
            </p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 p-5">
          <form key={`${session.data?.user?.email ?? "anon"}-${currency}`} className="grid gap-5" onSubmit={handleSaveProfile}>
            <div className="rounded-[28px] border border-white/70 bg-white/78 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
              <Field label="Name">
                <input className="form-control" defaultValue={session.data?.user?.name ?? ""} disabled={!isAuthorized || isSaving} name="name" placeholder="Your name" />
              </Field>
            </div>
            <div className="rounded-[28px] border border-white/70 bg-white/78 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
              <Field label="Email">
                <input className="form-control" defaultValue={session.data?.user?.email ?? ""} disabled={!isAuthorized || isSaving} name="email" placeholder="you@example.com" type="email" />
              </Field>
            </div>
            <div className="rounded-[28px] border border-white/70 bg-white/78 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
              <Field label="Currency">
                <select className="form-control" defaultValue={currency} disabled={!isAuthorized || isSaving} name="currency">
                  {currencies.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex items-center justify-between gap-4 rounded-[28px] border border-white/70 bg-white/78 p-4 text-sm shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
              <span>
                <span className="block font-semibold text-ink-950 dark:text-stone-50">Dark mode</span>
                <span className="mt-1 block text-xs leading-5 text-ink-500 dark:text-stone-400">Switch the dashboard atmosphere for lower-light viewing.</span>
              </span>
              <input checked={darkMode} className="h-5 w-5 accent-ink-900 dark:accent-stone-100" disabled={!isAuthorized || isSaving} onChange={(e) => setDarkMode(e.target.checked)} type="checkbox" />
            </label>
            <Button disabled={!isAuthorized || isSaving} type="submit" className="h-12 rounded-2xl text-base shadow-[0_16px_36px_rgba(109,40,217,0.24)]">
              {isSaving ? "Saving..." : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-[30px] border-white/70 bg-white/82 shadow-[0_24px_54px_rgba(72,38,111,0.1)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <CardHeader className="flex-col items-stretch gap-3 border-b border-stone-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(244,247,255,0.74))] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <CardTitle className="text-base tracking-tight">Experience</CardTitle>
          <p className="text-xs leading-5 text-ink-500 dark:text-stone-400">A couple of small controls shape how the whole dashboard feels.</p>
        </CardHeader>
        <CardContent className="space-y-3 p-4 text-sm leading-6 text-ink-500 dark:text-stone-400">
          <div className="rounded-[24px] border border-white/70 bg-white/78 p-3 dark:border-white/10 dark:bg-white/[0.04]">
            Currency changes affect how totals and reports are displayed across the app.
          </div>
          <div className="rounded-[24px] border border-white/70 bg-white/78 p-3 dark:border-white/10 dark:bg-white/[0.04]">
            Email updates use a verification flow, while your chosen dark mode is remembered on this device.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
