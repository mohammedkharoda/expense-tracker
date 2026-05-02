import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const accountType = pgEnum("account_type", ["cash", "bank", "card", "wallet", "savings"]);
export const transactionType = pgEnum("transaction_type", ["income", "expense", "transfer"]);
export const recurringCadence = pgEnum("recurring_cadence", ["daily", "weekly", "monthly", "yearly"]);
export const currencyCode = pgEnum("currency_code", ["INR", "USD", "EUR", "GBP", "AED", "SGD"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  authProviderId: varchar("auth_provider_id", { length: 160 }).notNull(),
  name: varchar("name", { length: 120 }),
  email: varchar("email", { length: 180 }).notNull(),
  defaultCurrency: currencyCode("default_currency").default("INR").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  authProviderIdIdx: uniqueIndex("users_auth_provider_id_idx").on(table.authProviderId),
  emailIdx: uniqueIndex("users_email_idx").on(table.email),
}));

export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  type: accountType("type").notNull(),
  currency: currencyCode("currency").default("INR").notNull(),
  openingBalanceMinor: integer("opening_balance_minor").default(0).notNull(),
  archived: boolean("archived").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdx: index("accounts_user_id_idx").on(table.userId),
}));

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  icon: varchar("icon", { length: 48 }).default("ReceiptText").notNull(),
  iconKey: varchar("icon_key", { length: 48 }),
  color: text("color").default("bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100").notNull(),
  fill: varchar("fill", { length: 32 }).default("#647a52").notNull(),
  isIncome: boolean("is_income").default(false).notNull(),
  excludeFromTotals: boolean("exclude_from_totals").default(false).notNull(),
  archived: boolean("archived").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userNameIdx: uniqueIndex("categories_user_name_idx").on(table.userId, table.name),
}));

export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "restrict" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }).notNull(),
  type: transactionType("type").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  amountMinor: integer("amount_minor").notNull(),
  currency: currencyCode("currency").default("INR").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  notes: text("notes"),
  iconKey: varchar("icon_key", { length: 48 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userDateIdx: index("transactions_user_occurred_idx").on(table.userId, table.occurredAt),
  accountIdx: index("transactions_account_id_idx").on(table.accountId),
  categoryIdx: index("transactions_category_id_idx").on(table.categoryId),
}));

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 32 }).notNull(),
}, (table) => ({
  userNameIdx: uniqueIndex("tags_user_name_idx").on(table.userId, table.name),
}));

export const transactionTags = pgTable("transaction_tags", {
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "cascade" }).notNull(),
  tagId: uuid("tag_id").references(() => tags.id, { onDelete: "cascade" }).notNull(),
}, (table) => ({
  transactionIdx: index("transaction_tags_transaction_idx").on(table.transactionId),
  tagIdx: index("transaction_tags_tag_idx").on(table.tagId),
}));

export const budgets = pgTable("budgets", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }).notNull(),
  month: varchar("month", { length: 7 }).notNull(),
  limitMinor: integer("limit_minor").notNull(),
  currency: currencyCode("currency").default("INR").notNull(),
  alertThreshold: integer("alert_threshold").default(80).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userMonthCategoryIdx: uniqueIndex("budgets_user_month_category_idx").on(table.userId, table.month, table.categoryId),
}));

export const recurringTransactions = pgTable("recurring_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "restrict" }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "restrict" }).notNull(),
  type: transactionType("type").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  amountMinor: integer("amount_minor").notNull(),
  currency: currencyCode("currency").default("INR").notNull(),
  cadence: recurringCadence("cadence").notNull(),
  nextRunOn: date("next_run_on").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userNextRunIdx: index("recurring_user_next_run_idx").on(table.userId, table.nextRunOn),
}));

export const attachments = pgTable("attachments", {
  id: uuid("id").defaultRandom().primaryKey(),
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "cascade" }).notNull(),
  fileName: varchar("file_name", { length: 180 }).notNull(),
  fileUrl: text("file_url").notNull(),
  mimeType: varchar("mime_type", { length: 120 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
