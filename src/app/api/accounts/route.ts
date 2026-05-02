import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { getAuthorizedUser, unauthorized } from "@/lib/api-helpers";

const DEFAULT_ACCOUNTS = [
  { name: "Primary Bank", type: "bank" as const },
  { name: "Credit Card", type: "card" as const },
  { name: "Cash Wallet", type: "cash" as const },
  { name: "Savings Pot", type: "savings" as const },
];

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return unauthorized();

  let rows = await db.select().from(accounts).where(eq(accounts.userId, user.id)).orderBy(accounts.createdAt);

  if (rows.length === 0) {
    const inserted = await db
      .insert(accounts)
      .values(DEFAULT_ACCOUNTS.map((a) => ({ userId: user.id, name: a.name, type: a.type })))
      .returning();
    rows = inserted;
  }

  return Response.json(rows);
}
