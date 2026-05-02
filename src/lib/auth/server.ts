import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
export { getAuth, isAuthConfigured } from "./neon";

type NeonSessionUser = {
  email: string;
  id: string;
  name?: string | null;
};

export async function ensureAppUser(authUser: NeonSessionUser) {
  const [existingUser] = await db.select().from(users).where(eq(users.authProviderId, authUser.id)).limit(1);

  if (existingUser) {
    if (existingUser.email !== authUser.email || existingUser.name !== authUser.name) {
      const [updatedUser] = await db
        .update(users)
        .set({
          email: authUser.email,
          name: authUser.name ?? existingUser.name,
        })
        .where(eq(users.id, existingUser.id))
        .returning();

      return updatedUser;
    }

    return existingUser;
  }

  const [existingByEmail] = await db.select().from(users).where(eq(users.email, authUser.email)).limit(1);

  if (existingByEmail) {
    const [updatedUser] = await db
      .update(users)
      .set({
        authProviderId: authUser.id,
        name: authUser.name ?? existingByEmail.name,
      })
      .where(eq(users.id, existingByEmail.id))
      .returning();

    return updatedUser;
  }

  const [createdUser] = await db
    .insert(users)
    .values({
      authProviderId: authUser.id,
      email: authUser.email,
      name: authUser.name,
    })
    .onConflictDoNothing({ target: users.authProviderId })
    .returning();

  if (createdUser) {
    return createdUser;
  }

  const [concurrentUser] = await db.select().from(users).where(eq(users.authProviderId, authUser.id)).limit(1);

  if (!concurrentUser) {
    throw new Error("Failed to provision the signed-in user.");
  }

  return concurrentUser;
}
