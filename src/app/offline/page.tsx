import { Wallet } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center bg-earth-100 px-6 text-ink-950 dark:bg-ink-950 dark:text-stone-50">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-md bg-sage-600 text-stone-50 dark:bg-moss-100 dark:text-ink-950">
          <Wallet size={28} />
        </div>
        <h1 className="mt-6 text-2xl font-semibold">You are offline</h1>
        <p className="mt-3 text-sm leading-6 text-ink-500 dark:text-stone-400">
          Ledger will reconnect when your network is back. Recent app screens stay available from the installable shell.
        </p>
      </div>
    </main>
  );
}
