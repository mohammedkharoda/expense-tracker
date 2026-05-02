import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tags } from "@/db/schema";
import { badRequest, getAuthorizedUser, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const rows = await db.select().from(tags).where(eq(tags.userId, user.id));
  return Response.json(rows);
}

export async function POST(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const { name } = body as { name: string };
  if (!name?.trim()) return badRequest("name required");

  const trimmed = name.trim().toLowerCase();

  const [existing] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.userId, user.id), eq(tags.name, trimmed)))
    .limit(1);

  if (existing) return Response.json(existing);

  const [row] = await db
    .insert(tags)
    .values({ userId: user.id, name: trimmed })
    .returning();

  return Response.json(row, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const { id } = await request.json().catch(() => ({})) as { id?: string };
  if (!id) return badRequest("id required");

  await db.delete(tags).where(and(eq(tags.id, id), eq(tags.userId, user.id)));
  return Response.json({ ok: true });
}
