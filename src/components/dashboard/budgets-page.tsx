"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney } from "@/utils/currency";
import { authClient } from "@/lib/auth/client";
import { budgets } from "@/lib/demo-data";
import { useDashboardStore } from "@/store/dashboard";
import { CategoryStatusCard } from "./category-status-card";

export function BudgetsPage() {
  const store = useDashboardStore();
  const { authEnabled, currency } = store;
  const totals = store.totals();
  const session = authClient.useSession();
  const isAuthorized = !authEnabled || Boolean(session.data?.user);

  if (!isAuthorized) {
    return (
      <EmptyState
        actionHref="/auth/sign-in?callbackUrl=/dashboard/budgets"
        actionLabel="Sign in"
        title="Sign in to manage budgets"
        description="Create and edit budgets after you authorize your account."
      />
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <CardHeader className="flex-col items-stretch gap-6 border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.16),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(250,243,255,0.86))] p-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.18),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_260px] xl:items-start">
            <div>
              <div className="inline-flex rounded-full border border-violet-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
                Planning
              </div>
              <CardTitle className="mt-4 text-[1.7rem] tracking-tight">Budgets</CardTitle>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500 dark:text-stone-400">
                Track how close each budget is to its limit without losing sight of the categories you keep separate.
              </p>
            </div>
            <div className="grid gap-3 rounded-[26px] border border-white/80 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Usage</p>
                <Badge className="rounded-full border-0 bg-violet-100 px-3 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">{totals.budgetUsed}%</Badge>
              </div>
              <p className="text-sm leading-6 text-ink-500 dark:text-stone-400">A quick percentage snapshot across your current budget templates.</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[24px] border border-rose-100 bg-white/80 p-4 shadow-sm dark:border-rose-400/10 dark:bg-white/[0.05]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-500 dark:text-rose-300">Spent</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-ink-950 dark:text-stone-50">{formatMoney(totals.expense, currency)}</p>
              <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Included monthly spend</p>
            </div>
            <div className="rounded-[24px] border border-emerald-100 bg-white/80 p-4 shadow-sm dark:border-emerald-400/10 dark:bg-white/[0.05]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-300">Balance</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-ink-950 dark:text-stone-50">{formatMoney(totals.balance, currency)}</p>
              <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">What remains after included totals</p>
            </div>
            <div className="rounded-[24px] border border-amber-100 bg-white/80 p-4 shadow-sm dark:border-amber-400/10 dark:bg-white/[0.05]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">Separate</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-ink-950 dark:text-stone-50">{formatMoney(totals.excludedSpend, currency)}</p>
              <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Outside budget totals</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-4">
          {budgets.length ? (
            budgets.map((budget) => {
              const used = budget.limit ? Math.round((budget.spent / budget.limit) * 100) : 0;
              return (
                <div key={budget.name} className="rounded-[26px] border border-white/70 bg-white/78 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
                  <div className="mb-3 flex items-center justify-between gap-4 text-sm">
                    <span className="font-semibold text-ink-950 dark:text-stone-50">{budget.name}</span>
                    <span className="text-xs text-ink-500 dark:text-stone-400">
                      {formatMoney(budget.spent, currency)} / {formatMoney(budget.limit, currency)}
                    </span>
                  </div>
                  <Progress value={used} indicatorClassName={budget.accent} />
                  <div className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-500 dark:text-stone-400">
                    <span>{used}% used</span>
                    <span>{formatMoney(Math.max(budget.limit - budget.spent, 0), currency)} left</span>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-ink-500 dark:text-stone-400">0 budgets</p>
          )}
        </CardContent>
      </Card>
      <CategoryStatusCard />
    </div>
  );
}
