import { Wallet } from "lucide-react";
import { formatMoney, type CurrencyCode } from "@/utils/currency";
import type { Account } from "@/types/expense";

export function AccountRow({ account, balance, currency }: { account: Account; balance: number; currency: CurrencyCode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[24px] border border-white/70 bg-white/82 p-3.5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-moss-100 text-moss-500 dark:bg-white/10 dark:text-stone-100">
          <Wallet size={17} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-950 dark:text-stone-50">{account.name}</p>
          <p className="text-xs capitalize text-ink-500 dark:text-stone-400">{account.type}</p>
        </div>
      </div>
      <p className="shrink-0 text-sm font-semibold tracking-tight text-ink-950 dark:text-stone-50">{formatMoney(balance, currency)}</p>
    </div>
  );
}
