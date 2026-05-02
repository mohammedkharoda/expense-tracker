import type { Category, Transaction, Account, Tag } from "@/types/expense";
import { formatMoney, type CurrencyCode } from "@/utils/currency";

export function downloadExcelWorkbook(input: {
  accounts?: Account[];
  categories: Category[];
  currency: CurrencyCode;
  reportMonth: string;
  tags?: Tag[];
  transactions: Transaction[];
  filterCategoryId?: string | null;
  includeExcluded?: boolean;
}) {
  const { categories, currency, reportMonth, transactions, filterCategoryId, includeExcluded = true } = input;
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const allMonthTxns = transactions.filter((t) => t.occurredOn.startsWith(reportMonth));
  const monthTxns = filterCategoryId
    ? allMonthTxns.filter((t) => t.categoryId === filterCategoryId)
    : includeExcluded
      ? allMonthTxns
      : allMonthTxns.filter((t) => !categoryById.get(t.categoryId)?.excludeFromTotals);

  const categorySlug = filterCategoryId
    ? `-${categoryById.get(filterCategoryId)?.name.toLowerCase().replace(/\s+/g, "-") ?? filterCategoryId}`
    : "";
  const fileMonth = reportMonth || new Date().toISOString().slice(0, 7);
  const workbookDate = `${fileMonth}-${new Date().toISOString().slice(8, 10)}`;

  const rows = monthTxns.map((t) => ({
    Title: t.title,
    Description: t.description ?? "",
    Amount: formatMoney(Math.abs(t.amount), currency),
  }));

  const totalExpense = monthTxns
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  return import("xlsx").then((XLSX) => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 30 }, { wch: 40 }, { wch: 18 }];
    XLSX.utils.sheet_add_aoa(ws, [["", "Total", formatMoney(totalExpense, currency)]], { origin: rows.length + 1 });
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, `expense-report-${workbookDate}${categorySlug}.xlsx`);
  });
}
