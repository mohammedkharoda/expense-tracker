import { z } from "zod";

export const transactionTypeSchema = z.enum(["income", "expense", "transfer"]);

export const currencySchema = z.enum(["INR", "USD", "EUR", "GBP", "AED", "SGD"]);

export const transactionSchema = z.object({
  type: transactionTypeSchema,
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  currency: currencySchema.default("INR"),
  title: z.string().min(2).max(120),
  categoryId: z.string().min(1),
  accountId: z.string().min(1),
  occurredAt: z.coerce.date(),
  notes: z.string().max(500).optional(),
  tags: z.array(z.string().min(1).max(32)).default([]),
});

export const budgetSchema = z.object({
  categoryId: z.string().min(1),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  limitAmount: z.coerce.number().positive(),
  currency: currencySchema.default("INR"),
  alertThreshold: z.coerce.number().min(50).max(100).default(80),
});

export const accountSchema = z.object({
  name: z.string().min(2).max(80),
  type: z.enum(["cash", "bank", "card", "wallet", "savings"]),
  currency: currencySchema.default("INR"),
  openingBalance: z.coerce.number().default(0),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(80),
  icon: z.string().min(1).max(48).default("ReceiptText"),
  color: z.string().min(1).max(160).default("bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100"),
  isIncome: z.boolean().default(false),
  excludeFromTotals: z.boolean().default(false),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type BudgetInput = z.infer<typeof budgetSchema>;
export type AccountInput = z.infer<typeof accountSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
