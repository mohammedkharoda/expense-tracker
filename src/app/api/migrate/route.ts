import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, categories, tags, transactionTags, transactions } from "@/db/schema";
import { badRequest, getAuthorizedUser, unauthorized } from "@/lib/api-helpers";

type LSCategory = {
  id: string;
  name: string;
  iconKey?: string | null;
  color?: string;
  fill?: string;
  kind: "expense" | "income";
  excludeFromTotals: boolean;
};

type LSTransaction = {
  id: string;
  title: string;
  description?: string;
  categoryId: string;
  accountId: string;
  amount: number;
  type: "income" | "expense" | "transfer";
  date: string;
  tagIds: string[];
  iconKey?: string | null;
};

type LSTag = { id: string; name: string };

export async function POST(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const {
    categories: lsCategories = [],
    transactions: lsTransactions = [],
    tags: lsTags = [],
  } = body as { categories?: LSCategory[]; transactions?: LSTransaction[]; tags?: LSTag[] };

  const categoryIdMap = new Map<string, string>();
  const tagIdMap = new Map<string, string>();
  const accountIdMap = new Map<string, string>();

  let userAccounts = await db.select().from(accounts).where(eq(accounts.userId, user.id));
  if (userAccounts.length === 0) {
    userAccounts = await db
      .insert(accounts)
      .values([
        { userId: user.id, name: "Primary Bank", type: "bank" },
        { userId: user.id, name: "Credit Card", type: "card" },
        { userId: user.id, name: "Cash Wallet", type: "cash" },
        { userId: user.id, name: "Savings Pot", type: "savings" },
      ])
      .returning();
  }
  const legacyAccountNames: Record<string, string> = {
    "acc-bank": "Primary Bank",
    "acc-card": "Credit Card",
    "acc-cash": "Cash Wallet",
    "acc-save": "Savings Pot",
  };
  for (const ua of userAccounts) {
    for (const [legacyId, name] of Object.entries(legacyAccountNames)) {
      if (ua.name === name) accountIdMap.set(legacyId, ua.id);
    }
    accountIdMap.set(ua.id, ua.id);
  }
  const fallbackAccountId = userAccounts[0]?.id;

  for (const cat of lsCategories) {
    const existing = await db
      .select()
      .from(categories)
      .where(and(eq(categories.userId, user.id), eq(categories.name, cat.name.trim())))
      .limit(1);
    if (existing[0]) {
      categoryIdMap.set(cat.id, existing[0].id);
      continue;
    }
    const [inserted] = await db
      .insert(categories)
      .values({
        userId: user.id,
        name: cat.name.trim(),
        icon: cat.iconKey ?? "ReceiptText",
        iconKey: cat.iconKey ?? null,
        color: cat.color ?? "bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100",
        fill: cat.fill ?? "#647a52",
        isIncome: cat.kind === "income",
        excludeFromTotals: cat.excludeFromTotals ?? false,
      })
      .returning();
    categoryIdMap.set(cat.id, inserted.id);
  }

  for (const tag of lsTags) {
    const trimmed = tag.name.trim().toLowerCase();
    const existing = await db
      .select()
      .from(tags)
      .where(and(eq(tags.userId, user.id), eq(tags.name, trimmed)))
      .limit(1);
    if (existing[0]) {
      tagIdMap.set(tag.id, existing[0].id);
      continue;
    }
    const [inserted] = await db
      .insert(tags)
      .values({ userId: user.id, name: trimmed })
      .returning();
    tagIdMap.set(tag.id, inserted.id);
  }

  for (const txn of lsTransactions) {
    const newCategoryId = categoryIdMap.get(txn.categoryId);
    const newAccountId = accountIdMap.get(txn.accountId) ?? fallbackAccountId;
    if (!newCategoryId || !newAccountId) continue;

    const amountMinor = Math.round(Math.abs(txn.amount) * 100);

    const [inserted] = await db
      .insert(transactions)
      .values({
        userId: user.id,
        title: txn.title.trim(),
        notes: txn.description ?? null,
        iconKey: txn.iconKey ?? null,
        type: txn.type,
        amountMinor: txn.type === "income" ? amountMinor : -amountMinor,
        currency: "INR",
        occurredAt: new Date(),
        accountId: newAccountId,
        categoryId: newCategoryId,
      })
      .returning();

    const newTagIds = (txn.tagIds ?? []).map((tid) => tagIdMap.get(tid)).filter(Boolean) as string[];
    if (newTagIds.length) {
      await db.insert(transactionTags).values(newTagIds.map((tagId) => ({ transactionId: inserted.id, tagId })));
    }
  }

  return Response.json({ ok: true, categoriesMigrated: lsCategories.length, transactionsMigrated: lsTransactions.length, tagsMigrated: lsTags.length });
}
