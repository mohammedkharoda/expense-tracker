"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartPlaceholder } from "@/components/ui/chart-placeholder";
import { EmptyState } from "@/components/ui/empty-state";
import { formatMoney } from "@/utils/currency";
import { useDashboardStore } from "@/store/dashboard";
import { MetricCard } from "./metric-card";
import { CategoryChip } from "./category-chip";
import { CategoryStatusCard } from "./category-status-card";
import { AccountsCard } from "./accounts-card";
import { TransactionRow } from "./transaction-row";

export function DashboardOverview() {
  const store = useDashboardStore();
  const { categories, currency, isAuthorized, mounted } = store;
  const cashflowTrend = store.cashflowTrend();
  const excludedTransactions = store.excludedTransactions();
  const recentTransactions = store.recentTransactions();
  const totals = store.totals();
  const hasTransactions = recentTransactions.length > 0;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section className="grid gap-3 sm:grid-cols-3">
          <MetricCard label="Balance" value={formatMoney(totals.balance, currency)} detail="Included month" tone="border-emerald-100" />
          <MetricCard label="Spent" value={formatMoney(totals.expense, currency)} detail="Included only" tone="border-rose-100" />
          <MetricCard label="Separate" value={formatMoney(totals.excludedSpend, currency)} detail={`${excludedTransactions.length} entries`} tone="border-amber-100" />
        </section>

        {hasTransactions ? (
          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
              <CardHeader className="items-center border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.16),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.9),rgba(250,243,255,0.82))] dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_left,rgba(126,58,242,0.18),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
                <div>
                  <div className="inline-flex rounded-full border border-violet-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-violet-700 shadow-sm dark:border-violet-400/20 dark:bg-white/10 dark:text-violet-200">
                    Overview
                  </div>
                  <CardTitle className="mt-4 text-[1.65rem] tracking-tight">Cashflow</CardTitle>
                  <p className="mt-1 text-sm leading-6 text-ink-500 dark:text-stone-400">A quick read on how money is moving this month.</p>
                </div>
                <Badge className="rounded-full border-0 bg-violet-100 px-3 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">This month</Badge>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[240px]">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={cashflowTrend} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="income" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="5%" stopColor="#516f5a" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#516f5a" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-stone-200 dark:text-white/10" />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "currentColor", fontSize: 12 }} />
                        <YAxis hide />
                        <Tooltip formatter={(value) => formatMoney(Number(value), currency)} contentStyle={{ borderRadius: 8, border: "1px solid rgba(120, 113, 108, .24)" }} />
                        <Area type="monotone" dataKey="income" stroke="#516f5a" fill="url(#income)" strokeWidth={2} />
                        <Area type="monotone" dataKey="expense" stroke="#78716c" fill="transparent" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartPlaceholder />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
              <CardHeader className="items-center border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.9),rgba(255,247,251,0.82))] dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
                <div>
                  <div className="inline-flex rounded-full border border-rose-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-700 shadow-sm dark:border-rose-400/20 dark:bg-white/10 dark:text-rose-200">
                    Activity
                  </div>
                  <CardTitle className="mt-4 text-[1.5rem] tracking-tight">Recent</CardTitle>
                  <p className="mt-1 text-sm leading-6 text-ink-500 dark:text-stone-400">Your latest transactions, ready for a quick review.</p>
                </div>
                {isAuthorized ? (
                  <Button asChild size="sm" variant="secondary" className="rounded-2xl">
                    <Link href="/dashboard/transactions">Open</Link>
                  </Button>
                ) : (
                  <Button disabled size="sm" variant="secondary" className="rounded-2xl">
                    Open
                  </Button>
                )}
              </CardHeader>
              <CardContent className="max-h-80 space-y-3 overflow-y-auto p-4">
                {recentTransactions.map((transaction) => (
                  <TransactionRow key={transaction.id} transaction={transaction} />
                ))}
              </CardContent>
            </Card>
          </section>
        ) : (
          <EmptyState
            actionHref="/dashboard/categories"
            actionLabel="Create category"
            disabled={!isAuthorized}
            title="Nothing tracked yet"
            description="Start with a normal category or a separate trip category."
          />
        )}
      </div>

      <aside className="space-y-6">
        <CategoryStatusCard />
        <AccountsCard />
        <Card className="overflow-hidden rounded-[30px] border-white/70 bg-white/82 shadow-[0_24px_54px_rgba(72,38,111,0.1)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
          <CardHeader className="items-center border-b border-stone-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(244,247,255,0.74))] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
            <div>
              <CardTitle className="text-base tracking-tight">Categories</CardTitle>
              <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Your most used buckets at a glance.</p>
            </div>
            <Badge className="rounded-full border-0 bg-sky-100 px-3 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200">{categories.length}</Badge>
          </CardHeader>
          <CardContent className="p-4">
            {categories.length ? (
              <div className="space-y-3">
                {categories.slice(0, 5).map((category) => (
                  <div key={category.id} className="rounded-[24px] border border-white/70 bg-white/78 p-3 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
                    <CategoryChip category={category} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-500 dark:text-stone-400">0 categories</p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
