import { CheckSquare2, Pencil, Square, Tag, Trash2 } from "lucide-react";
import { cn } from "@/utils/cn";
import { formatMoney } from "@/utils/currency";
import { iconMap } from "@/utils/icons";
import { useDashboardStore } from "@/store/dashboard";
import type { Tag as TagType, Transaction } from "@/types/expense";

export function TransactionRow({
  transaction,
  onDelete,
  onEdit,
  onSelect,
  selected,
}: {
  transaction: Transaction;
  onDelete?: () => void;
  onEdit?: () => void;
  onSelect?: () => void;
  selected?: boolean;
}) {
  const { accounts, categories, currency, tags, isAuthorized } = useDashboardStore();
  const category = categories.find((item) => item.id === transaction.categoryId);
  const account = accounts.find((item) => item.id === transaction.accountId);
  const Icon = transaction.iconKey ? iconMap[transaction.iconKey] : null;
  const fallbackLetter = (category?.name ?? transaction.title).trim().charAt(0).toUpperCase() || "?";
  const isPositive = transaction.amount > 0;
  const txnTags = (transaction.tagIds ?? []).map((id) => tags.find((t) => t.id === id)).filter(Boolean) as TagType[];

  if (transaction.id !== "__legacy__") {
    return (
      <div className={cn(
        "group rounded-[26px] border p-4 shadow-[0_18px_40px_rgba(72,38,111,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_rgba(72,38,111,0.14)] dark:shadow-none",
        selected
          ? "border-violet-300/80 bg-violet-50/80 dark:border-violet-500/30 dark:bg-violet-500/[0.07]"
          : "border-white/70 bg-white/78 hover:border-violet-200/80 dark:border-white/10 dark:bg-white/4 dark:hover:border-white/20",
      )}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {onSelect && (
              <button
                type="button"
                onClick={onSelect}
                className="mt-0.5 shrink-0 text-ink-400 transition hover:text-violet-600 dark:text-stone-500 dark:hover:text-violet-300"
                aria-label={selected ? "Deselect" : "Select"}
              >
                {selected ? <CheckSquare2 size={18} className="text-violet-600 dark:text-violet-300" /> : <Square size={18} />}
              </button>
            )}
            <div className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-2xl shadow-sm", category?.color ?? "bg-moss-100 text-moss-500 dark:bg-white/10 dark:text-stone-100")}>
              {Icon ? <Icon size={18} /> : <span className="text-sm font-semibold uppercase">{fallbackLetter}</span>}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-[15px] font-semibold text-ink-950 dark:text-stone-50">{transaction.title}</p>
                <span className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                  transaction.type === "income"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                    : transaction.type === "expense"
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"
                      : "bg-stone-100 text-stone-600 dark:bg-white/10 dark:text-stone-300",
                )}>
                  {transaction.type}
                </span>
              </div>

              {transaction.description && (
                <p className="mt-1 truncate text-sm italic text-violet-500/90 dark:text-violet-200/80">{transaction.description}</p>
              )}

              <p className="mt-1 truncate text-xs leading-5 text-ink-500 dark:text-stone-400">
                {category?.name ?? "Uncategorized"} / {account?.name ?? "Account"} / {transaction.date}
              </p>

              {txnTags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {txnTags.map((tag) => (
                    <span key={tag.id} className="flex items-center gap-1 rounded-full bg-stone-100/90 px-2 py-0.5 text-[11px] font-medium text-ink-600 dark:bg-white/10 dark:text-stone-200">
                      <Tag size={9} />
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 sm:justify-end">
            {(onEdit || onDelete) && isAuthorized && (
              <div className="flex items-center gap-1 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100">
                {onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="rounded-2xl border border-stone-200/80 bg-white/80 p-2 text-ink-500 shadow-sm transition hover:border-violet-200 hover:text-violet-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-400 dark:hover:text-violet-200"
                    aria-label="Edit transaction"
                  >
                    <Pencil size={14} />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={onDelete}
                    className="rounded-2xl border border-stone-200/80 bg-white/80 p-2 text-ink-500 shadow-sm transition hover:border-rose-200 hover:text-rose-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-stone-400 dark:hover:text-rose-300"
                    aria-label="Delete transaction"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="text-right">
              <p className={cn("text-lg font-semibold tracking-tight", isPositive ? "text-emerald-800 dark:text-emerald-100" : "text-ink-950 dark:text-stone-50")}>
                {formatMoney(Math.abs(transaction.amount), currency)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-ink-400 dark:text-stone-500">{category?.excludeFromTotals ? "Separate" : "Included"}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-center justify-between gap-3 rounded-md border border-earth-200 bg-earth-50 p-3 transition-all duration-200 hover:border-moss-200 hover:shadow-sm dark:border-white/10 dark:bg-white/4 dark:hover:border-white/20">
      <div className="flex min-w-0 items-center gap-3">
        <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", category?.color ?? "bg-moss-100 text-moss-500 dark:bg-white/10 dark:text-stone-100")}>
          {Icon ? <Icon size={16} /> : <span className="text-xs font-semibold uppercase">{fallbackLetter}</span>}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{transaction.title}</p>
            <span className={cn(
              "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              transaction.type === "income"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                : transaction.type === "expense"
                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                  : "bg-stone-100 text-stone-600 dark:bg-white/10 dark:text-stone-300",
            )}>
              {transaction.type}
            </span>
          </div>
          {transaction.description && (
            <p className="truncate text-xs text-ink-400 dark:text-stone-500 italic">{transaction.description}</p>
          )}
          <p className="truncate text-xs text-ink-500 dark:text-stone-400">
            {category?.name ?? "Uncategorized"} / {account?.name ?? "Account"} / {transaction.date}
          </p>
          {txnTags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {txnTags.map((tag) => (
                <span key={tag.id} className="flex items-center gap-0.5 rounded-full bg-moss-100 px-1.5 py-0.5 text-[10px] font-medium text-moss-600 dark:bg-moss-100/15 dark:text-moss-100">
                  <Tag size={8} />
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {(onEdit || onDelete) && isAuthorized && (
          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="rounded-md p-1.5 text-ink-400 hover:bg-earth-200 hover:text-ink-950 dark:text-stone-500 dark:hover:bg-white/10 dark:hover:text-stone-50"
                aria-label="Edit transaction"
              >
                <Pencil size={14} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="rounded-md p-1.5 text-ink-400 hover:bg-red-100 hover:text-red-600 dark:text-stone-500 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                aria-label="Delete transaction"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
        <div className="text-right">
          <p className={cn("text-sm font-semibold", isPositive ? "text-emerald-800 dark:text-emerald-100" : "text-ink-950 dark:text-stone-50")}>
            {formatMoney(Math.abs(transaction.amount), currency)}
          </p>
          {category?.excludeFromTotals ? <p className="mt-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">Separate</p> : null}
        </div>
      </div>
    </div>
  );
}
