import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { badRequest, getAuthorizedUser, notFound, unauthorized } from "@/lib/api-helpers";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const { name, iconKey, color, fill, isIncome, excludeFromTotals } = body as {
    name?: string;
    iconKey?: string | null;
    color?: string;
    fill?: string;
    isIncome?: boolean;
    excludeFromTotals?: boolean;
  };

  const updates: Partial<typeof categories.$inferInsert> = {};
  if (name !== undefined) { updates.name = name.trim(); updates.icon = iconKey ?? "ReceiptText"; }
  if (iconKey !== undefined) updates.iconKey = iconKey;
  if (color !== undefined) updates.color = color;
  if (fill !== undefined) updates.fill = fill;
  if (isIncome !== undefined) updates.isIncome = isIncome;
  if (excludeFromTotals !== undefined) updates.excludeFromTotals = excludeFromTotals;

  const [row] = await db
    .update(categories)
    .set(updates)
    .where(and(eq(categories.id, id), eq(categories.userId, user.id)))
    .returning();

  if (!row) return notFound();
  return Response.json(row);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const { id } = await params;
  const [row] = await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, user.id)))
    .returning({ id: categories.id });

  if (!row) return notFound();
  return Response.json({ ok: true });
}
