import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { tags, transactionTags, transactions } from "@/db/schema";
import { badRequest, getAuthorizedUser, unauthorized } from "@/lib/api-helpers";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, user.id))
    .orderBy(desc(transactions.occurredAt));

  if (rows.length === 0) return Response.json([]);

  const txnIds = rows.map((r) => r.id);
  const tagLinks = await db
    .select({ transactionId: transactionTags.transactionId, tagId: transactionTags.tagId, tagName: tags.name })
    .from(transactionTags)
    .innerJoin(tags, eq(transactionTags.tagId, tags.id))
    .where(inArray(transactionTags.transactionId, txnIds));

  const tagsByTxn = new Map<string, { id: string; name: string }[]>();
  for (const link of tagLinks) {
    const arr = tagsByTxn.get(link.transactionId) ?? [];
    arr.push({ id: link.tagId, name: link.tagName });
    tagsByTxn.set(link.transactionId, arr);
  }

  return Response.json(
    rows.map((r) => ({
      ...r,
      tagIds: (tagsByTxn.get(r.id) ?? []).map((t) => t.id),
    })),
  );
}

export async function POST(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const { title, notes, iconKey, type, amountMinor, currency, occurredAt, accountId, categoryId, tagIds } = body as {
    title: string;
    notes?: string | null;
    iconKey?: string | null;
    type: "income" | "expense" | "transfer";
    amountMinor: number;
    currency?: string;
    occurredAt: string;
    accountId: string;
    categoryId: string;
    tagIds?: string[];
  };

  if (!title?.trim()) return badRequest("title required");
  if (!type) return badRequest("type required");
  if (amountMinor === undefined) return badRequest("amountMinor required");
  if (!accountId) return badRequest("accountId required");
  if (!categoryId) return badRequest("categoryId required");

  const [row] = await db
    .insert(transactions)
    .values({
      userId: user.id,
      title: title.trim(),
      notes: notes ?? null,
      iconKey: iconKey ?? null,
      type,
      amountMinor,
      currency: (currency as "INR") ?? "INR",
      occurredAt: new Date(occurredAt),
      accountId,
      categoryId,
    })
    .returning();

  if (tagIds?.length) {
    const validTagIds = Array.from(new Set(tagIds.filter((tagId) => UUID_RE.test(tagId))));
    if (validTagIds.length) {
      const persistedTags = await db
        .select({ id: tags.id })
        .from(tags)
        .where(and(eq(tags.userId, user.id), inArray(tags.id, validTagIds)));
      const persistedTagIds = persistedTags.map((tag) => tag.id);
      if (persistedTagIds.length) {
        await db.insert(transactionTags).values(persistedTagIds.map((tagId) => ({ transactionId: row.id, tagId })));
      }
      return Response.json({ ...row, tagIds: persistedTagIds }, { status: 201 });
    }
  }

  return Response.json({ ...row, tagIds: [] }, { status: 201 });
}
