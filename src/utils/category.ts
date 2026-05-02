import type { Category } from "@/types/expense";
import type { CategoryIconKey } from "@/utils/icons";

export const categoryStyles = [
  { color: "bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100", fill: "#647a52" },
  { color: "bg-clay-100 text-clay-500 dark:bg-clay-100/15 dark:text-clay-100", fill: "#9b6f54" },
  { color: "bg-fern-100 text-fern-500 dark:bg-fern-100/15 dark:text-fern-100", fill: "#4f7659" },
  { color: "bg-earth-200 text-ink-700 dark:bg-earth-200/15 dark:text-earth-100", fill: "#7c7566" },
  { color: "bg-sage-100 text-sage-600 dark:bg-sage-100/15 dark:text-sage-100", fill: "#4c6041" },
];

export function dbRowToCategory(row: {
  id: string;
  name: string;
  iconKey: string | null;
  color: string;
  fill: string;
  isIncome: boolean;
  excludeFromTotals: boolean;
}): Category {
  const style = categoryStyles.find((s) => s.color === row.color) ?? categoryStyles[0];
  return {
    id: row.id,
    name: row.name,
    iconKey: (row.iconKey as CategoryIconKey) ?? null,
    color: row.color,
    fill: row.fill ?? style.fill,
    kind: row.isIncome ? "income" : "expense",
    excludeFromTotals: row.excludeFromTotals,
  };
}
