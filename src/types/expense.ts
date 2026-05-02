import type { CategoryIconKey } from "@/utils/icons";
import type { CurrencyCode } from "@/utils/currency";

export type { CategoryIconKey, CurrencyCode };

export type CategoryKind = "expense" | "income";

export type Tag = {
  id: string;
  name: string;
};

export type Category = {
  id: string;
  name: string;
  iconKey?: CategoryIconKey | null;
  color: string;
  fill: string;
  kind: CategoryKind;
  excludeFromTotals: boolean;
};

export type Transaction = {
  id: string;
  title: string;
  categoryId: string;
  accountId: string;
  amount: number;
  type: "income" | "expense" | "transfer";
  date: string;
  occurredOn: string;
  tagIds: string[];
  iconKey?: CategoryIconKey | null;
  description?: string;
};

export type Account = {
  id: string;
  name: string;
  type: string;
  openingBalanceMinor: number;
};

export type Totals = {
  accountBalance: number;
  balance: number;
  budgetUsed: number;
  excludedSpend: number;
  expense: number;
  income: number;
};

export type CashflowPoint = {
  month: string;
  income: number;
  expense: number;
};

export type CategorySpend = {
  name: string;
  value: number;
  fill: string;
};

export type CreateCategoryInput = {
  name: string;
  kind: CategoryKind;
  excludeFromTotals: boolean;
  iconKey?: CategoryIconKey | null;
};

export type CreateTransactionInput = {
  type: Transaction["type"];
  amount: number;
  title: string;
  description?: string;
  categoryId: string;
  accountId: string;
  tagIds: string[];
  occurredOn: string;
  iconKey?: CategoryIconKey | null;
};

export type UpdateTransactionInput = {
  title: string;
  description?: string;
  amount: number;
  categoryId: string;
  accountId: string;
  tagIds: string[];
  occurredOn: string;
  iconKey?: CategoryIconKey | null;
};
