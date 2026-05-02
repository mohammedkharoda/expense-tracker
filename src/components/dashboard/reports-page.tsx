"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartPlaceholder } from "@/components/ui/chart-placeholder";
import { formatMoney } from "@/utils/currency";
import { formatMonthLabel, toDateInputValue } from "@/utils/date";
import { downloadExcelWorkbook } from "@/utils/export";
import { useDashboardStore } from "@/store/dashboard";
import { CategoryStatusCard } from "./category-status-card";

export function ReportsPage() {
  const { accounts, categories, currency, mounted, tags, transactions } = useDashboardStore();
  const [isExporting, setIsExporting] = useState(false);
  const [reportMonth, setReportMonth] = useState(() => toDateInputValue(new Date()).slice(0, 7));
  const [exportCategoryId, setExportCategoryId] = useState<string>("__all__");
  const [includeExcluded, setIncludeExcluded] = useState(true);
  const expenseCategories = useMemo(() => categories.filter((category) => category.kind === "expense"), [categories]);
  const reportCategorySpend = useMemo(() => {
    return expenseCategories
      .filter((category) => includeExcluded || !category.excludeFromTotals)
      .filter((category) => exportCategoryId === "__all__" || category.id === exportCategoryId)
      .map((category) => ({
        id: category.id,
        name: category.name,
        fill: category.fill,
        excludeFromTotals: category.excludeFromTotals,
        value: Math.abs(
          transactions
            .filter((transaction) => transaction.type === "expense" && transaction.categoryId === category.id && transaction.occurredOn.startsWith(reportMonth))
            .reduce((sum, transaction) => sum + transaction.amount, 0),
        ),
      }))
      .filter((item) => item.value > 0);
  }, [expenseCategories, exportCategoryId, includeExcluded, reportMonth, transactions]);

  async function handleExportExcel() {
    try {
      setIsExporting(true);
      await downloadExcelWorkbook({
        accounts,
        categories,
        currency,
        reportMonth,
        tags,
        transactions,
        filterCategoryId: exportCategoryId === "__all__" ? null : exportCategoryId,
        includeExcluded,
      });
      toast.success("Excel exported");
    } catch (error) {
      console.error("Excel export failed:", error);
      toast.error("Failed to export Excel");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <CardHeader className="flex-col items-stretch gap-6 border-b border-stone-200/70 bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(255,247,251,0.84))] p-5 dark:border-white/10 dark:bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.12),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_280px] xl:items-start">
            <div>
              <div className="inline-flex rounded-full border border-rose-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-rose-700 shadow-sm dark:border-rose-400/20 dark:bg-white/10 dark:text-rose-200">
                Insights
              </div>
              <CardTitle className="mt-4 text-[1.7rem] tracking-tight">Spending reports</CardTitle>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500 dark:text-stone-400">
                Explore category trends for the selected month and export a polished Excel report when you need it.
              </p>
            </div>
            <div className="grid gap-3 rounded-[26px] border border-white/80 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.05]">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-stone-500">Window</p>
                <Badge className="rounded-full border-0 bg-violet-100 px-3 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">{reportCategorySpend.length} categories</Badge>
              </div>
              <p className="text-base font-semibold text-ink-950 dark:text-stone-100">{formatMonthLabel(reportMonth)}</p>
              <p className="text-xs leading-5 text-ink-500 dark:text-stone-400">Export the visible month and keep separate categories included only when you want them.</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[180px_minmax(0,1fr)_auto]">
            <input className="form-control h-11 rounded-2xl text-sm" type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} />
            <select className="form-control h-11 rounded-2xl text-sm" value={exportCategoryId} onChange={(e) => setExportCategoryId(e.target.value)}>
              <option value="__all__">All categories</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.excludeFromTotals ? " (separate)" : ""}</option>
              ))}
            </select>
            <Button onClick={handleExportExcel} size="sm" type="button" variant="secondary" disabled={isExporting} className="h-11 rounded-2xl px-4">
              <Download size={15} />
              {isExporting ? "Exporting..." : "Export Excel"}
            </Button>
          </div>

          {exportCategoryId === "__all__" && (
            <label className="inline-flex w-fit items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-2 text-xs font-medium text-ink-600 shadow-sm dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-300">
              <input type="checkbox" checked={includeExcluded} onChange={(e) => setIncludeExcluded(e.target.checked)} className="h-3.5 w-3.5 accent-ink-900 dark:accent-stone-100" />
              Include separate categories
            </label>
          )}
        </CardHeader>
        <CardContent className="p-5">
          {reportCategorySpend.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <div className="h-[360px] rounded-[28px] border border-white/70 bg-white/70 p-3 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportCategorySpend}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={68}
                        outerRadius={112}
                        paddingAngle={3}
                      >
                        {reportCategorySpend.map((entry) => (
                          <Cell key={entry.id} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatMoney(Number(value), currency)} contentStyle={{ borderRadius: 12, border: "1px solid rgba(120, 113, 108, .24)" }} />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartPlaceholder />
                )}
              </div>

              <div className="h-[360px] rounded-[28px] border border-white/70 bg-white/70 p-3 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportCategorySpend} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="currentColor" className="text-stone-200 dark:text-white/10" />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "currentColor", fontSize: 12 }} />
                      <YAxis hide />
                      <Tooltip formatter={(value) => formatMoney(Number(value), currency)} contentStyle={{ borderRadius: 8, border: "1px solid rgba(120, 113, 108, .24)" }} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {reportCategorySpend.map((entry) => (
                          <Cell key={entry.id} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartPlaceholder />
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-500 dark:text-stone-400">0 report data</p>
          )}
        </CardContent>
      </Card>
      <CategoryStatusCard />
    </div>
  );
}
