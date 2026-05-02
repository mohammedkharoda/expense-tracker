export const STORAGE_KEY_CATEGORIES = "expense-tracker-categories-v2";
export const STORAGE_KEY_TRANSACTIONS = "expense-tracker-transactions-v2";
export const STORAGE_KEY_TAGS = "expense-tracker-tags-v1";
export const STORAGE_KEY_MIGRATION = "expense-tracker-migrated-v1";
export const STORAGE_KEY_DARK_MODE = "walletwise-dark-mode";

export async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json() as Promise<T>;
}

export async function mutateJson(url: string, method: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${url} failed`);
  return res.json();
}
