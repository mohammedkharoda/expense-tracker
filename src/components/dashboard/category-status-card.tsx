import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/utils/currency";
import { useDashboardStore } from "@/store/dashboard";
import { CategoryChip } from "./category-chip";

export function CategoryStatusCard() {
  const store = useDashboardStore();
  const { categories, currency, transactions } = store;
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const excludedTransactions = useMemo(
    () => transactions.filter((t) => categoryById.get(t.categoryId)?.excludeFromTotals),
    [transactions, categoryById],
  );
  const totals = store.totals();
  const separateCategories = categories.filter((category) => category.excludeFromTotals);

  return (
    <Card className="overflow-hidden rounded-[30px] border-white/70 bg-white/82 shadow-[0_24px_54px_rgba(72,38,111,0.1)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
      <CardHeader className="items-center border-b border-stone-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(249,243,255,0.74))] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
        <div>
          <CardTitle className="text-base tracking-tight">Separate</CardTitle>
          <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Trips and one-off categories outside the main totals.</p>
        </div>
        <Badge className="rounded-full border-0 bg-amber-100 px-3 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">{formatMoney(totals.excludedSpend, currency)}</Badge>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        {separateCategories.length ? (
          separateCategories.map((category) => {
            const amount = Math.abs(excludedTransactions.filter((item) => item.categoryId === category.id).reduce((sum, item) => sum + item.amount, 0));
            return (
              <div key={category.id} className="flex items-center justify-between gap-3 rounded-[24px] border border-white/70 bg-white/78 p-3 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
                <CategoryChip category={category} />
                <p className="text-sm font-semibold tracking-tight text-ink-950 dark:text-stone-50">{formatMoney(amount, currency)}</p>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-ink-500 dark:text-stone-400">0 separate categories</p>
        )}
      </CardContent>
    </Card>
  );
}
