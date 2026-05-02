import { getAuth, isAuthConfigured } from "@/lib/auth/neon";
import { ensureAppUser } from "@/lib/auth/server";

export async function getAuthorizedUser() {
  if (!isAuthConfigured()) return null;
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return null;
  return ensureAppUser(session.user);
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

export function notFound() {
  return Response.json({ error: "Not found" }, { status: 404 });
}
