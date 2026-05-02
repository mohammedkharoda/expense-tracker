import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/utils/currency";
import { useDashboardStore } from "@/store/dashboard";
import { AccountRow } from "./account-row";

export function AccountsCard() {
  const store = useDashboardStore();
  const { accounts, currency, transactions } = store;
  const totals = store.totals();

  return (
    <Card className="overflow-hidden rounded-[30px] border-white/70 bg-white/82 shadow-[0_24px_54px_rgba(72,38,111,0.1)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
      <CardHeader className="items-center border-b border-stone-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(239,250,244,0.74))] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
        <div>
          <CardTitle className="text-base tracking-tight">Accounts</CardTitle>
          <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Keep an eye on balances across wallets and banks.</p>
        </div>
        <Badge className="rounded-full border-0 bg-emerald-100 px-4 text-sm font-semibold tabular-nums text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">
          {formatMoney(totals.accountBalance, currency)}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        {accounts.map((account) => {
          const balance = account.openingBalanceMinor / 100 + transactions.filter((item) => item.accountId === account.id).reduce((sum, item) => sum + item.amount, 0);
          return <AccountRow key={account.id} account={account} balance={balance} currency={currency} />;
        })}
      </CardContent>
    </Card>
  );
}
