import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { badRequest, getAuthorizedUser, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, user.id))
    .orderBy(categories.createdAt);

  return Response.json(rows);
}

export async function POST(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body) return badRequest("Invalid JSON");

  const { name, iconKey, color, fill, isIncome, excludeFromTotals } = body as {
    name: string;
    iconKey?: string | null;
    color?: string;
    fill?: string;
    isIncome?: boolean;
    excludeFromTotals?: boolean;
  };

  if (!name?.trim()) return badRequest("name required");

  const [row] = await db
    .insert(categories)
    .values({
      userId: user.id,
      name: name.trim(),
      icon: iconKey ?? "ReceiptText",
      iconKey: iconKey ?? null,
      color: color ?? "bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100",
      fill: fill ?? "#647a52",
      isIncome: isIncome ?? false,
      excludeFromTotals: excludeFromTotals ?? false,
    })
    .returning();

  return Response.json(row, { status: 201 });
}
