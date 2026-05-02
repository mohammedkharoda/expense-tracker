import type { Transaction } from "@/types/expense";
import type { CategoryIconKey } from "@/utils/icons";
import { toDateInputValue, formatTransactionDate } from "@/utils/date";

export function dbAmountToFloat(amountMinor: number): number {
  return amountMinor / 100;
}

export function dbRowToTransaction(row: {
  id: string;
  title: string;
  notes: string | null;
  iconKey: string | null;
  type: "income" | "expense" | "transfer";
  amountMinor: number;
  occurredAt: Date | string;
  categoryId: string;
  accountId: string;
  tagIds?: string[];
}): Transaction {
  const occurredOn = toDateInputValue(row.occurredAt);
  return {
    id: row.id,
    title: row.title,
    description: row.notes ?? undefined,
    iconKey: (row.iconKey as CategoryIconKey) ?? null,
    type: row.type,
    amount: dbAmountToFloat(row.amountMinor),
    date: formatTransactionDate(occurredOn),
    occurredOn,
    categoryId: row.categoryId,
    accountId: row.accountId,
    tagIds: row.tagIds ?? [],
  };
}

export function uniqTagIds(tagIds: string[]) {
  return Array.from(new Set(tagIds));
}

export function replaceTagId(items: string[], oldId: string, newId: string) {
  return uniqTagIds(items.map((id) => (id === oldId ? newId : id)));
}
