"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  ChartNoAxesCombined,
  CircleDollarSign,
  Footprints,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  SlidersHorizontal,
  SunMedium,
  Target,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthStatus } from "@/components/auth-status";
import { MobileNavLink } from "@/components/ui/mobile-nav-link";
import { currencies } from "@/utils/currency";
import { formatMonthLabel } from "@/utils/date";
import { cn } from "@/utils/cn";
import { authClient } from "@/lib/auth/client";
import { useDashboardStore } from "@/store/dashboard";
import { STORAGE_KEY_DARK_MODE, STORAGE_KEY_MIGRATION, STORAGE_KEY_CATEGORIES, STORAGE_KEY_TRANSACTIONS, STORAGE_KEY_TAGS } from "@/utils/api";
import type { CurrencyCode } from "@/utils/currency";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transactions", href: "/dashboard/transactions", icon: CircleDollarSign },
  { label: "Categories", href: "/dashboard/categories", icon: SlidersHorizontal },
  { label: "Budgets", href: "/dashboard/budgets", icon: Target },
  { label: "Reports", href: "/dashboard/reports", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

function isNavActive(href: string, pathname: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

export function DashboardShell({
  authEnabled,
  children,
}: {
  authEnabled?: boolean;
  children: React.ReactNode;
}) {
  const authEnabledValue = Boolean(authEnabled);
  const session = authClient.useSession();
  const isAuthorized = !authEnabledValue || (Boolean(session.data?.user) && !session.isPending);

  const { setAuth, setDarkMode, setCurrency, loadData, setMounted } = useDashboardStore();

  // Sync auth state into store
  useEffect(() => {
    setAuth(authEnabledValue, isAuthorized);
  }, [authEnabledValue, isAuthorized, setAuth]);

  // Init dark mode from localStorage
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY_DARK_MODE);
    const isDark = saved !== null ? saved === "1" : true;
    setDarkMode(isDark);
  }, [setDarkMode]);

  // Load data when authorized
  useEffect(() => {
    if (!isAuthorized) {
      setMounted(true);
      return;
    }

    void loadData().then(async () => {
      // LocalStorage migration (one-time)
      const alreadyMigrated = window.localStorage.getItem(STORAGE_KEY_MIGRATION);
      if (!alreadyMigrated) {
        await maybeMigrateLocalStorage();
        window.localStorage.setItem(STORAGE_KEY_MIGRATION, "1");
      }
    });
  }, [isAuthorized, loadData, setMounted]);

  // Load profile currency
  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;
    fetch("/api/profile")
      .then((r) => r.ok ? r.json() : null)
      .then((profile: { defaultCurrency: CurrencyCode } | null) => {
        if (!cancelled && profile?.defaultCurrency) setCurrency(profile.defaultCurrency);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isAuthorized, setCurrency]);

  return <DashboardShellLayout authEnabled={authEnabledValue}>{children}</DashboardShellLayout>;
}

async function maybeMigrateLocalStorage() {
  const lsCats = window.localStorage.getItem(STORAGE_KEY_CATEGORIES);
  const lsTxns = window.localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
  const lsTags = window.localStorage.getItem(STORAGE_KEY_TAGS);

  window.localStorage.removeItem(STORAGE_KEY_CATEGORIES);
  window.localStorage.removeItem(STORAGE_KEY_TRANSACTIONS);
  window.localStorage.removeItem(STORAGE_KEY_TAGS);

  if (!lsCats && !lsTxns && !lsTags) return;

  const payload = {
    categories: lsCats ? JSON.parse(lsCats) : [],
    transactions: lsTxns ? JSON.parse(lsTxns) : [],
    tags: lsTags ? JSON.parse(lsTags) : [],
  };
  if (!payload.categories.length && !payload.transactions.length) return;

  const res = await fetch("/api/migrate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    await useDashboardStore.getState().loadData();
    const { toast } = await import("sonner");
    toast.success("Local data migrated to cloud");
  }
}

function DashboardShellLayout({
  authEnabled,
  children,
}: {
  authEnabled: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { isAuthorized, currency, darkMode, setCurrency, setDarkMode } = useDashboardStore();

  const activeLabel = navItems.find((item) => isNavActive(item.href, pathname))?.label ?? "Dashboard";
  const showAuthPrompt = authEnabled && !isAuthorized;
  const currentMonth = new Date().toISOString().slice(0, 7);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#fcfbff_0%,#f5eef7_46%,#efeaf5_100%)] text-ink-950 dark:bg-[linear-gradient(180deg,#120a1d_0%,#140b1f_55%,#1d112e_100%)] dark:text-stone-50">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,209,168,0.35)_0%,rgba(255,209,168,0)_68%)] blur-2xl" />
        <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(151,126,255,0.22)_0%,rgba(151,126,255,0)_70%)] blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(113,174,152,0.16)_0%,rgba(113,174,152,0)_70%)] blur-3xl" />
      </div>

      {showAuthPrompt && <AuthPrompt />}

      <div className="relative flex min-h-screen">
        <Sidebar pathname={pathname} isAuthorized={isAuthorized} currentMonth={currentMonth} />
        <section className="page-intro min-w-0 flex-1 pb-24 lg:pb-0">
          <DashboardHeader
            activeLabel={activeLabel}
            currentMonth={currentMonth}
            currency={currency}
            darkMode={darkMode}
            isAuthorized={isAuthorized}
            authEnabled={authEnabled}
            onCurrencyChange={setCurrency}
            onDarkModeToggle={() => setDarkMode(!darkMode)}
          />
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</div>
        </section>
      </div>

      <MobileNav pathname={pathname} isAuthorized={isAuthorized} />
    </main>
  );
}

function AuthPrompt() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-900/30 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Get started</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-600 dark:text-stone-400">
            Sign in or create an account to start tracking expenses, budgets, and reports.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button asChild>
              <Link href="/auth/sign-up">Sign up</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/auth/sign-in">Sign in</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Sidebar({
  pathname,
  isAuthorized,
  currentMonth,
}: {
  pathname: string;
  isAuthorized: boolean;
  currentMonth: string;
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[290px] shrink-0 border-r border-white/50 bg-white/58 px-5 py-6 backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.03] lg:block">
      <div className="flex items-center gap-3 rounded-[28px] border border-white/70 bg-white/80 p-3 shadow-[0_24px_60px_rgba(58,33,88,0.08)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
        <Image alt="Walletwise logo" height={58} src="/image/wisewallet.png" width={58} className="rounded-2xl" />
        <div>
          <p className="text-sm font-semibold tracking-[0.18em] text-ink-400 uppercase">Walletwise</p>
          <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">A softer way to track spending</p>
        </div>
      </div>

      <div className="mt-8">
        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-ink-400 dark:text-stone-500">Workspace</p>
      </div>

      <nav className="space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex h-12 items-center gap-3 rounded-2xl px-4 text-sm font-medium text-ink-500 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/80 hover:text-ink-950 hover:shadow-[0_16px_30px_rgba(67,44,106,0.08)] dark:text-stone-400 dark:hover:bg-white/[0.08] dark:hover:text-stone-50 dark:hover:shadow-none",
              isNavActive(item.href, pathname) &&
                "bg-[linear-gradient(135deg,rgba(111,73,182,0.16),rgba(255,255,255,0.9))] text-ink-950 shadow-[0_20px_40px_rgba(85,52,140,0.14)] ring-1 ring-white/80 dark:bg-[linear-gradient(135deg,rgba(124,82,187,0.24),rgba(255,255,255,0.06))] dark:text-stone-50 dark:ring-white/10 dark:shadow-none",
            )}
          >
            <item.icon size={18} />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-8 rounded-[28px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,250,244,0.95),rgba(255,240,233,0.88))] p-5 shadow-[0_22px_50px_rgba(190,125,88,0.14)] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] dark:shadow-none">
        <div className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/80 text-clay-500 dark:bg-white/10 dark:text-clay-100">
            <Footprints size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold">Separate spending</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-clay-500/80 dark:text-stone-500">Trips and one-offs</p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-ink-500 dark:text-stone-400">Keep travel bursts, events, and temporary plans beautifully outside your monthly totals.</p>
        {isAuthorized ? (
          <Button asChild className="mt-5 w-full" size="sm" variant="secondary">
            <Link href="/dashboard/categories">
              <Plus size={15} />
              Category
            </Link>
          </Button>
        ) : (
          <Button className="mt-4 w-full" disabled size="sm" variant="secondary">
            <Plus size={15} />
            Category
          </Button>
        )}
      </div>

      <div className="mt-auto pt-8">
        <div className="rounded-[24px] border border-white/60 bg-white/75 p-4 shadow-[0_18px_40px_rgba(60,33,94,0.08)] dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-400 dark:text-stone-500">Current month</p>
          <p className="mt-2 text-lg font-semibold">{formatMonthLabel(currentMonth)}</p>
          <p className="mt-1 text-xs text-ink-500 dark:text-stone-400">Stay on top of what moved, what lingers, and what deserves attention.</p>
        </div>
      </div>
    </aside>
  );
}

function DashboardHeader({
  activeLabel,
  currentMonth,
  currency,
  darkMode,
  isAuthorized,
  authEnabled,
  onCurrencyChange,
  onDarkModeToggle,
}: {
  activeLabel: string;
  currentMonth: string;
  currency: CurrencyCode;
  darkMode: boolean;
  isAuthorized: boolean;
  authEnabled: boolean;
  onCurrencyChange: (c: CurrencyCode) => void;
  onDarkModeToggle: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 bg-[rgba(244,240,248,0.72)] px-4 py-4 backdrop-blur-xl dark:bg-[rgba(20,11,31,0.72)] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between gap-3 rounded-[30px] border border-white/60 bg-white/72 px-5 py-4 shadow-[0_24px_60px_rgba(73,42,118,0.1)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400 dark:text-stone-500">{formatMonthLabel(currentMonth)}</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight sm:text-3xl">{activeLabel}</h1>
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="currency">Currency</label>
            <select
              id="currency"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              disabled={!isAuthorized}
              className="dropdown-surface control-surface h-11 rounded-2xl border border-earth-200/80 bg-white/85 px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-ink-900/20 dark:border-white/10 dark:bg-white/[0.05]"
            >
              {currencies.map((item) => (
                <option key={item.code} value={item.code}>{item.code}</option>
              ))}
            </select>
            <Button aria-label="Toggle theme" disabled={!isAuthorized} onClick={onDarkModeToggle} size="icon" variant="secondary">
              {darkMode ? <SunMedium size={18} /> : <Moon size={18} />}
            </Button>
            {isAuthorized ? (
              <Button asChild className="hidden rounded-2xl px-5 sm:inline-flex">
                <Link href="/dashboard/transactions">
                  <Plus size={18} />
                  Add
                </Link>
              </Button>
            ) : (
              <Button className="hidden rounded-2xl px-5 sm:inline-flex" disabled>
                <Plus size={18} />
                Add
              </Button>
            )}
            <div className="hidden md:block">
              <AuthStatus enabled={authEnabled} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function MobileNav({ pathname, isAuthorized }: { pathname: string; isAuthorized: boolean }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/70 bg-white/82 px-2 py-2 backdrop-blur-2xl dark:border-white/10 dark:bg-ink-950/92 lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {navItems.slice(0, 2).map((item) => (
          <MobileNavLink key={item.href} active={pathname === item.href} href={item.href} icon={item.icon} label={item.label} />
        ))}
        {isAuthorized ? (
          <Link
            className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-sage-600 text-white shadow-lg shadow-sage-600/15 dark:bg-moss-100 dark:text-ink-950"
            href="/dashboard/transactions"
            aria-label="Add transaction"
          >
            <Plus size={22} />
          </Link>
        ) : (
          <div
            className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-sage-600/60 text-white/80 shadow-lg shadow-sage-600/15 dark:bg-moss-100/60 dark:text-ink-950/70"
            aria-disabled="true"
          >
            <Plus size={22} />
          </div>
        )}
        {navItems.slice(2, 4).map((item) => (
          <MobileNavLink key={item.href} active={pathname.startsWith(item.href)} href={item.href} icon={item.icon} label={item.label} />
        ))}
      </div>
    </nav>
  );
}
