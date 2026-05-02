"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { defaultCurrency } from "@/utils/currency";
import { categoryStyles, dbRowToCategory } from "@/utils/category";
import { dbRowToTransaction, uniqTagIds, replaceTagId } from "@/utils/transaction";
import { formatTransactionDate, toOccurredAtIso } from "@/utils/date";
import { fetchJson, mutateJson, STORAGE_KEY_DARK_MODE } from "@/utils/api";
import { budgets } from "@/lib/demo-data";
import type {
  Account,
  Category,
  CashflowPoint,
  CategorySpend,
  CreateCategoryInput,
  CreateTransactionInput,
  Tag,
  Totals,
  Transaction,
  UpdateTransactionInput,
  CurrencyCode,
} from "@/types/expense";

type PendingTagMap = Map<string, Promise<string | null>>;

type DashboardState = {
  // data
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  tags: Tag[];

  // ui
  currency: CurrencyCode;
  darkMode: boolean;
  mounted: boolean;
  authEnabled: boolean;
  isAuthorized: boolean;

  // internal — not exposed on the public API
  _pendingTags: PendingTagMap;

  // computed (derived on read)
  totals: () => Totals;
  activeTransactions: () => Transaction[];
  excludedTransactions: () => Transaction[];
  recentTransactions: () => Transaction[];
  cashflowTrend: () => CashflowPoint[];
  categorySpend: () => CategorySpend[];

  // setters / actions
  setAccounts: (v: Account[]) => void;
  setCategories: (v: Category[]) => void;
  setTransactions: (v: Transaction[]) => void;
  setTags: (v: Tag[]) => void;
  setCurrency: (v: CurrencyCode) => void;
  setDarkMode: (v: boolean) => void;
  setMounted: (v: boolean) => void;
  setAuth: (authEnabled: boolean, isAuthorized: boolean) => void;

  // mutations
  createCategory: (input: CreateCategoryInput) => Category | null;
  createTransaction: (input: CreateTransactionInput) => void;
  updateTransaction: (id: string, input: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;
  createTag: (name: string) => Tag | null;
  toggleCategoryTotals: (categoryId: string) => void;
  loadData: () => Promise<void>;
};

const RECENT_LIMIT = 10;

export const useDashboardStore = create<DashboardState>()((set, get) => ({
  accounts: [],
  categories: [],
  transactions: [],
  tags: [],
  currency: defaultCurrency,
  darkMode: true,
  mounted: false,
  authEnabled: false,
  isAuthorized: false,
  _pendingTags: new Map(),

  // ─── computed ───────────────────────────────────────────────────────────────

  activeTransactions: () => {
    const { transactions, categories } = get();
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    return transactions.filter((t) => !categoryById.get(t.categoryId)?.excludeFromTotals);
  },

  excludedTransactions: () => {
    const { transactions, categories } = get();
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    return transactions.filter((t) => categoryById.get(t.categoryId)?.excludeFromTotals);
  },

  recentTransactions: () => get().transactions.slice(0, RECENT_LIMIT),

  cashflowTrend: () => {
    const active = get().activeTransactions();
    if (!active.length) return [];
    const income = active.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = Math.abs(active.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0));
    return [{ month: "Now", income, expense }];
  },

  categorySpend: () => {
    const { categories } = get();
    const active = get().activeTransactions();
    return categories
      .filter((c) => c.kind === "expense" && !c.excludeFromTotals)
      .map((c) => ({
        name: c.name,
        value: Math.abs(active.filter((t) => t.categoryId === c.id && t.type === "expense").reduce((s, t) => s + t.amount, 0)),
        fill: c.fill,
      }))
      .filter((item) => item.value > 0);
  },

  totals: () => {
    const { accounts, transactions } = get();
    const active = get().activeTransactions();
    const excluded = get().excludedTransactions();
    const income = active.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = Math.abs(active.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0));
    const excludedSpend = Math.abs(excluded.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0));
    const accountBalance = accounts.reduce((s, a) => s + a.openingBalanceMinor / 100, 0) + transactions.reduce((s, t) => s + t.amount, 0);
    const budgetLimit = budgets.reduce((s, b) => s + b.limit, 0);
    const budgetSpent = budgets.reduce((s, b) => s + b.spent, 0);
    return {
      accountBalance,
      balance: income - expense,
      budgetUsed: budgetLimit ? Math.round((budgetSpent / budgetLimit) * 100) : 0,
      excludedSpend,
      expense,
      income,
    };
  },

  // ─── setters ────────────────────────────────────────────────────────────────

  setAccounts: (accounts) => set({ accounts }),
  setCategories: (categories) => set({ categories }),
  setTransactions: (transactions) => set({ transactions }),
  setTags: (tags) => set({ tags }),
  setCurrency: (currency) => set({ currency }),
  setMounted: (mounted) => set({ mounted }),
  setAuth: (authEnabled, isAuthorized) => set({ authEnabled, isAuthorized }),

  setDarkMode: (darkMode) => {
    set({ darkMode });
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem(STORAGE_KEY_DARK_MODE, darkMode ? "1" : "0");
  },

  // ─── data loading ────────────────────────────────────────────────────────────

  loadData: async () => {
    try {
      const [accs, cats, txns, fetchedTags] = await Promise.all([
        fetchJson<Account[]>("/api/accounts"),
        fetchJson<Parameters<typeof dbRowToCategory>[0][]>("/api/categories"),
        fetchJson<Parameters<typeof dbRowToTransaction>[0][]>("/api/transactions"),
        fetchJson<Tag[]>("/api/tags"),
      ]);
      set({
        accounts: accs,
        categories: cats.map(dbRowToCategory),
        transactions: txns.map(dbRowToTransaction),
        tags: fetchedTags,
      });
    } catch (err) {
      console.error("DB load failed:", err);
      toast.error("Failed to load data");
    } finally {
      set({ mounted: true });
    }
  },

  // ─── mutations ───────────────────────────────────────────────────────────────

  createCategory: (input) => {
    if (!get().isAuthorized) return null;
    const { categories } = get();
    const style = categoryStyles[categories.length % categoryStyles.length];
    const optimisticId = `opt-cat-${Date.now().toString(36)}`;
    const newCat: Category = {
      id: optimisticId,
      name: input.name.trim(),
      iconKey: input.iconKey ?? null,
      kind: input.kind,
      excludeFromTotals: input.excludeFromTotals,
      ...style,
    };
    set({ categories: [...categories, newCat] });

    mutateJson("/api/categories", "POST", {
      name: input.name.trim(),
      iconKey: input.iconKey ?? null,
      color: style.color,
      fill: style.fill,
      isIncome: input.kind === "income",
      excludeFromTotals: input.excludeFromTotals,
    })
      .then((row) => {
        set((s) => ({ categories: s.categories.map((c) => (c.id === optimisticId ? dbRowToCategory(row) : c)) }));
        toast.success("Category created");
      })
      .catch(() => {
        set((s) => ({ categories: s.categories.filter((c) => c.id !== optimisticId) }));
        toast.error("Failed to create category");
      });

    return newCat;
  },

  createTransaction: (input) => {
    if (!get().isAuthorized) return;
    const amount = input.type === "income" ? Math.abs(input.amount) : -Math.abs(input.amount);
    const optimisticId = `opt-txn-${Date.now().toString(36)}`;
    const newTxn: Transaction = {
      id: optimisticId,
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      categoryId: input.categoryId,
      accountId: input.accountId,
      amount,
      type: input.type,
      date: formatTransactionDate(input.occurredOn),
      occurredOn: input.occurredOn,
      tagIds: input.tagIds,
      iconKey: input.iconKey ?? null,
    };
    set((s) => ({ transactions: [newTxn, ...s.transactions] }));

    const { _pendingTags } = get();
    void resolveTagIds(input.tagIds, _pendingTags)
      .then((resolvedTagIds) =>
        mutateJson("/api/transactions", "POST", {
          title: input.title.trim(),
          notes: input.description?.trim() || null,
          iconKey: input.iconKey ?? null,
          type: input.type,
          amountMinor: Math.round(Math.abs(input.amount) * 100) * (input.type === "income" ? 1 : -1),
          occurredAt: toOccurredAtIso(input.occurredOn),
          accountId: input.accountId,
          categoryId: input.categoryId,
          tagIds: resolvedTagIds,
        }),
      )
      .then((row) => {
        set((s) => ({ transactions: s.transactions.map((t) => (t.id === optimisticId ? dbRowToTransaction(row) : t)) }));
        toast.success("Transaction saved");
      })
      .catch(() => {
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== optimisticId) }));
        toast.error("Failed to save transaction");
      });
  },

  deleteTransaction: (id) => {
    if (!get().isAuthorized) return;
    const { transactions, tags } = get();
    const dying = transactions.find((t) => t.id === id);
    const remaining = transactions.filter((t) => t.id !== id);
    set({ transactions: remaining });

    if (dying?.tagIds.length) {
      const usedElsewhere = new Set(remaining.flatMap((t) => t.tagIds));
      set({ tags: tags.filter((tag) => usedElsewhere.has(tag.id) || !dying.tagIds.includes(tag.id)) });
    }

    fetch(`/api/transactions/${id}`, { method: "DELETE" })
      .then((r) => {
        if (!r.ok) throw new Error();
        toast.success("Transaction deleted");
      })
      .catch(() => {
        if (dying) set((s) => ({ transactions: [dying, ...s.transactions] }));
        toast.error("Failed to delete transaction");
      });
  },

  updateTransaction: (id, input) => {
    if (!get().isAuthorized) return;
    const { transactions, _pendingTags } = get();
    const original = transactions.find((t) => t.id === id);

    set({
      transactions: transactions.map((item) =>
        item.id === id
          ? {
              ...item,
              title: input.title.trim(),
              description: input.description?.trim() || undefined,
              amount: item.type === "income" ? Math.abs(input.amount) : -Math.abs(input.amount),
              categoryId: input.categoryId,
              accountId: input.accountId,
              tagIds: input.tagIds,
              iconKey: input.iconKey ?? null,
              occurredOn: input.occurredOn,
              date: formatTransactionDate(input.occurredOn),
            }
          : item,
      ),
    });

    void resolveTagIds(input.tagIds, _pendingTags)
      .then((resolvedTagIds) =>
        mutateJson(`/api/transactions/${id}`, "PATCH", {
          title: input.title.trim(),
          notes: input.description?.trim() || null,
          iconKey: input.iconKey ?? null,
          amountMinor: Math.round(Math.abs(input.amount) * 100) * (original?.type === "income" ? 1 : -1),
          categoryId: input.categoryId,
          accountId: input.accountId,
          occurredAt: toOccurredAtIso(input.occurredOn),
          tagIds: resolvedTagIds,
        }),
      )
      .then(() => toast.success("Transaction updated"))
      .catch(() => {
        if (original) set((s) => ({ transactions: s.transactions.map((t) => (t.id === id ? original : t)) }));
        toast.error("Failed to update transaction");
      });
  },

  createTag: (name) => {
    if (!get().isAuthorized) return null;
    const trimmed = name.trim().toLowerCase();
    if (!trimmed) return null;
    const existing = get().tags.find((t) => t.name === trimmed);
    if (existing) return existing;

    const optimisticTag: Tag = { id: `opt-tag-${Date.now().toString(36)}`, name: trimmed };
    set((s) => ({ tags: [...s.tags, optimisticTag] }));

    const createPromise = mutateJson("/api/tags", "POST", { name: trimmed })
      .then((row: Tag) => {
        set((s) => ({
          tags: s.tags.map((t) => (t.id === optimisticTag.id ? row : t)),
          transactions: s.transactions.map((item) => ({
            ...item,
            tagIds: replaceTagId(item.tagIds, optimisticTag.id, row.id),
          })),
        }));
        return row.id;
      })
      .catch(() => {
        set((s) => ({
          tags: s.tags.filter((t) => t.id !== optimisticTag.id),
          transactions: s.transactions.map((item) => ({
            ...item,
            tagIds: item.tagIds.filter((tagId) => tagId !== optimisticTag.id),
          })),
        }));
        return null;
      })
      .finally(() => {
        get()._pendingTags.delete(optimisticTag.id);
      });

    get()._pendingTags.set(optimisticTag.id, createPromise);
    return optimisticTag;
  },

  toggleCategoryTotals: (categoryId) => {
    if (!get().isAuthorized) return;
    const cat = get().categories.find((c) => c.id === categoryId);
    if (!cat) return;
    const newVal = !cat.excludeFromTotals;
    set((s) => ({
      categories: s.categories.map((item) =>
        item.id === categoryId ? { ...item, excludeFromTotals: newVal } : item,
      ),
    }));
    mutateJson(`/api/categories/${categoryId}`, "PATCH", { excludeFromTotals: newVal }).catch(() => {
      set((s) => ({
        categories: s.categories.map((item) =>
          item.id === categoryId ? { ...item, excludeFromTotals: !newVal } : item,
        ),
      }));
    });
  },
}));

function resolveTagIds(tagIds: string[], pendingMap: PendingTagMap): Promise<string[]> {
  return Promise.all(
    tagIds.map((id) => pendingMap.get(id) ?? Promise.resolve(id)),
  ).then((ids) => uniqTagIds(ids.filter(Boolean) as string[]));
}
