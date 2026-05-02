import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
import { badRequest, getAuthorizedUser, unauthorized } from "@/lib/api-helpers";
import { currencySchema } from "@/lib/validations";

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    defaultCurrency: user.defaultCurrency,
  });
}

export async function PATCH(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const updates: Partial<typeof users.$inferInsert> = {};

  if (typeof body.name === "string") {
    const trimmedName = body.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      return badRequest("Name must be between 2 and 120 characters");
    }
    updates.name = trimmedName;
  }

  if (body.defaultCurrency !== undefined) {
    const parsedCurrency = currencySchema.safeParse(body.defaultCurrency);
    if (!parsedCurrency.success) {
      return badRequest("Invalid currency");
    }
    updates.defaultCurrency = parsedCurrency.data;
  }

  if (!Object.keys(updates).length) {
    return badRequest("No updates provided");
  }

  updates.updatedAt = new Date();

  const [updatedUser] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, user.id))
    .returning();

  return Response.json(updatedUser);
}
