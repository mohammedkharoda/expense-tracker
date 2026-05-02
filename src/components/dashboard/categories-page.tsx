"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { IconPickerPopover } from "@/components/ui/icon-picker-popover";
import { cn } from "@/utils/cn";
import { useDashboardStore } from "@/store/dashboard";
import type { CategoryIconKey } from "@/utils/icons";
import type { CategoryKind } from "@/types/expense";
import { CategoryChip } from "./category-chip";

export function CategoriesPage() {
  const { categories, createCategory, isAuthorized, toggleCategoryTotals } = useDashboardStore();
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [excludeFromTotals, setExcludeFromTotals] = useState(false);
  const [iconKey, setIconKey] = useState<"auto" | CategoryIconKey>("auto");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthorized) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    if (!name) return;
    createCategory({ name, kind, excludeFromTotals, iconKey: iconKey === "auto" ? null : iconKey });
    event.currentTarget.reset();
    setKind("expense");
    setExcludeFromTotals(false);
    setIconKey("auto");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]">
      <div className="xl:sticky xl:top-28 xl:self-start">
        <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
          <div className="border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.16),transparent_44%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(250,243,255,0.88))] px-5 py-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.2),transparent_36%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
            <div className="inline-flex rounded-full border border-violet-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
              Structure
            </div>
            <h2 className="mt-4 text-[1.55rem] font-semibold tracking-tight text-ink-950 dark:text-stone-50">Create category</h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-ink-500 dark:text-stone-400">
              Build clean buckets for everyday spending, income, or one-off plans you want to track separately.
            </p>
          </div>

          <CardContent className="p-5">
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <Field label="Name">
                <input className="form-control" disabled={!isAuthorized} name="name" placeholder="Goa trip" required />
              </Field>
              <Field label="Type">
                <select className="form-control" disabled={!isAuthorized} value={kind} onChange={(e) => setKind(e.target.value as CategoryKind)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </Field>
              <div className="grid gap-4 rounded-[28px] border border-stone-200/80 bg-[linear-gradient(180deg,rgba(249,245,255,0.88),rgba(255,255,255,0.92))] p-4 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
                <div className="grid gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Icon</span>
                  <IconPickerPopover value={iconKey} onChange={setIconKey} disabled={!isAuthorized} />
                </div>
                <label className="flex items-start gap-3 rounded-[22px] border border-moss-100/80 bg-white/76 p-3 text-sm shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
                  <input
                    checked={excludeFromTotals}
                    className="mt-1 h-4 w-4 accent-ink-900 dark:accent-stone-100"
                    onChange={(e) => setExcludeFromTotals(e.target.checked)}
                    disabled={!isAuthorized}
                    type="checkbox"
                  />
                  <span>
                    <span className="block font-semibold text-ink-950 dark:text-stone-50">Track separately</span>
                    <span className="mt-1 block text-xs leading-5 text-ink-500 dark:text-stone-400">Keep this category outside your monthly totals for trips and one-off plans.</span>
                  </span>
                </label>
              </div>
              <Button disabled={!isAuthorized} type="submit" className="h-12 rounded-2xl text-base shadow-[0_16px_36px_rgba(109,40,217,0.24)]">
                <Plus size={17} />
                Create category
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <CardHeader className="flex-col items-stretch gap-6 border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.9),rgba(255,247,251,0.82))] p-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_260px] xl:items-start">
            <div>
              <div className="inline-flex rounded-full border border-rose-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-700 shadow-sm dark:border-rose-400/20 dark:bg-white/10 dark:text-rose-200">
                Library
              </div>
              <CardTitle className="mt-4 text-[1.7rem] tracking-tight">Categories</CardTitle>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500 dark:text-stone-400">
                Keep your categories organized and jump straight into logging income or expenses from the one you choose.
              </p>
            </div>
            <div className="grid gap-3 rounded-[26px] border border-white/80 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Count</p>
                <Badge className="rounded-full border-0 bg-violet-100 px-3 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">{categories.length}</Badge>
              </div>
              <p className="text-sm leading-6 text-ink-500 dark:text-stone-400">Expense and income categories both live here, including separate buckets for special plans.</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 p-4 md:grid-cols-2">
          {categories.length ? (
            categories.map((category) => (
              <div key={category.id} className="rounded-[28px] border border-white/70 bg-white/78 p-4 shadow-[0_18px_40px_rgba(72,38,111,0.08)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
                <Link
                  className="block rounded-[22px] p-3 transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900/20 dark:hover:bg-white/[0.06]"
                  href={`/dashboard/transactions?categoryId=${encodeURIComponent(category.id)}&type=${encodeURIComponent(category.kind)}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <CategoryChip category={category} />
                    <span className={cn(
                      "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
                      category.kind === "income"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
                    )}>
                      {category.kind}
                    </span>
                  </div>
                </Link>
                <div className="mt-4 grid gap-2">
                  <Button asChild size="sm" type="button" className="rounded-2xl">
                    <Link href={`/dashboard/transactions?categoryId=${encodeURIComponent(category.id)}&type=${encodeURIComponent(category.kind)}`}>
                      <Plus size={15} />
                      {category.kind === "income" ? "Add income" : "Add expense"}
                    </Link>
                  </Button>
                  <Button className="w-full rounded-2xl" disabled={!isAuthorized} onClick={() => toggleCategoryTotals(category.id)} size="sm" type="button" variant="secondary">
                    {category.excludeFromTotals ? "Include in totals" : "Track separately"}
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="md:col-span-2">
              <p className="text-sm text-ink-500 dark:text-stone-400">0 categories</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
