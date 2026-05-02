import { and, eq, inArray, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { tags, transactionTags, transactions } from "@/db/schema";
import { badRequest, getAuthorizedUser, notFound, unauthorized } from "@/lib/api-helpers";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const { title, notes, iconKey, amountMinor, categoryId, accountId, occurredAt, tagIds } = body as {
    title?: string;
    notes?: string | null;
    iconKey?: string | null;
    amountMinor?: number;
    categoryId?: string;
    accountId?: string;
    occurredAt?: string;
    tagIds?: string[];
  };

  const updates: Partial<typeof transactions.$inferInsert> = { updatedAt: new Date() };
  if (title !== undefined) updates.title = title.trim();
  if (notes !== undefined) updates.notes = notes;
  if (iconKey !== undefined) updates.iconKey = iconKey;
  if (amountMinor !== undefined) updates.amountMinor = amountMinor;
  if (categoryId !== undefined) updates.categoryId = categoryId;
  if (accountId !== undefined) updates.accountId = accountId;
  if (occurredAt !== undefined) updates.occurredAt = new Date(occurredAt);

  const [row] = await db
    .update(transactions)
    .set(updates)
    .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)))
    .returning();

  if (!row) return notFound();

  if (tagIds !== undefined) {
    const validTagIds = Array.from(new Set(tagIds.filter((tagId) => UUID_RE.test(tagId))));
    const persistedTags = validTagIds.length
      ? await db
          .select({ id: tags.id })
          .from(tags)
          .where(and(eq(tags.userId, user.id), inArray(tags.id, validTagIds)))
      : [];
    const persistedTagIds = persistedTags.map((tag) => tag.id);

    if (persistedTagIds.length === 0) {
      await db.delete(transactionTags).where(eq(transactionTags.transactionId, id));
    } else {
      await db.delete(transactionTags).where(
        and(eq(transactionTags.transactionId, id), notInArray(transactionTags.tagId, persistedTagIds)),
      );
      const existing = await db
        .select({ tagId: transactionTags.tagId })
        .from(transactionTags)
        .where(eq(transactionTags.transactionId, id));
      const existingIds = new Set(existing.map((e) => e.tagId));
      const toInsert = persistedTagIds.filter((tid) => !existingIds.has(tid));
      if (toInsert.length) {
        await db.insert(transactionTags).values(toInsert.map((tagId) => ({ transactionId: id, tagId })));
      }
    }

    return Response.json({ ...row, tagIds: persistedTagIds });
  }

  return Response.json({ ...row, tagIds: tagIds ?? [] });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const { id } = await params;

  const tagLinks = await db
    .select({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, id));

  const [row] = await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)))
    .returning({ id: transactions.id });

  if (!row) return notFound();

  if (tagLinks.length) {
    const deletedTagIds = tagLinks.map((l) => l.tagId);
    const stillUsed = await db
      .select({ tagId: transactionTags.tagId })
      .from(transactionTags)
      .where(inArray(transactionTags.tagId, deletedTagIds));
    const stillUsedIds = new Set(stillUsed.map((r) => r.tagId));
    const orphans = deletedTagIds.filter((tid) => !stillUsedIds.has(tid));
    if (orphans.length) {
      await db.delete(tags).where(inArray(tags.id, orphans));
    }
  }

  return Response.json({ ok: true });
}
