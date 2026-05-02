# Walletwise — Expense Tracker

Next.js 16 app with Neon PostgreSQL, Drizzle ORM, Zustand, and Tailwind v4.

## Architecture

### State management

**Zustand store** at `src/store/dashboard.ts` — single source of truth for all client state:

- `accounts`, `categories`, `transactions`, `tags` — server data
- `currency`, `darkMode`, `mounted`, `authEnabled`, `isAuthorized` — UI state
- `totals()`, `activeTransactions()`, `excludedTransactions()`, `recentTransactions()`, `cashflowTrend()`, `categorySpend()` — derived selectors (called as functions, not stored)
- All CRUD mutations live on the store (optimistic + API call pattern)

**No React Context API.** `DashboardShell` (in `src/components/dashboard-shell.tsx`) bootstraps the store via `useEffect`s. Components consume the store directly via `useDashboardStore()`.

### Directory layout

```text
src/
  app/            Next.js pages + API routes
  components/
    dashboard/    Page-level components (overview, transactions, categories, …)
    ui/           Primitive components (button, card, badge, …)
    dashboard-shell.tsx  Layout + store bootstrap
    auth-*.tsx    Auth UI
  store/
    dashboard.ts  Zustand store (state + mutations + derived selectors)
  utils/          Pure utilities (no React, no server)
    cn.ts         clsx + tailwind-merge
    currency.ts   Currency list, formatting, conversion
    date.ts       Date formatting helpers
    category.ts   Category styles, dbRowToCategory
    transaction.ts dbRowToTransaction, tag helpers
    icons.ts      Lucide icon map + CategoryIconKey type
    expr.ts       Math expression evaluator (calculator input)
    export.ts     Excel workbook export
    api.ts        fetchJson, mutateJson, localStorage key constants
  types/
    expense.ts    All domain types (Account, Category, Transaction, Tag, Totals, etc.)
  lib/            Server-only or thin re-exports kept for API routes
    auth/         Neon Auth (client + server + neon config)
    api-helpers.ts  getAuthorizedUser, unauthorized, badRequest, notFound
    validations.ts  Zod schemas
    demo-data.ts    Static budget demo data
    expense-utils.ts  Re-exports from utils/ (backwards compat)
    currency.ts     Re-exports from utils/currency
    icons.ts        Re-exports from utils/icons
    utils.ts        Re-exports cn from utils/cn
  db/
    index.ts      Drizzle + Neon connection
    schema.ts     Drizzle schema (users, accounts, categories, transactions, tags, budgets, …)
```

### Key patterns

**Optimistic updates** — every mutation immediately updates the store, then fires the API call. On failure it reverts. On success it replaces the optimistic ID with the real DB ID.

**Derived selectors** — `totals()`, `activeTransactions()`, etc. are plain functions on the store object, called inline in components. They are NOT stored values, so they always re-derive from current state.

**Dark mode** — `setDarkMode` in the store also toggles `document.documentElement.classList` and writes to localStorage. No separate effect needed in components.

**Tag pending map** — `_pendingTags` in the store is a `Map<optimisticId, Promise<realId>>` used to resolve tag IDs before sending to the API. Not exposed to consumers.

### CSS conventions

- **Noise texture** — `.app-noise` (page-level overlay) and `.surface-noise` (per-card via `::after`). Both are denser in light mode, reduced in dark.
- **Scrollbar** — themed via CSS variables (`--scrollbar-thumb`, `--scrollbar-track`). Purple in light, white/translucent in dark.
- **Dropdowns/select** — `.form-control` on `<select>` adds a custom SVG chevron, `option` elements get themed background.
- **Form controls** — `.form-control` for inputs/selects, `.control-surface` for button-like surfaces.

### Auth

Neon Auth (passwordless). `isAuthConfigured()` checks env vars. If not configured, `authEnabled = false` and all data is demo-only. API routes use `getAuthorizedUser()` from `src/lib/api-helpers.ts`.

### Database

Drizzle ORM with Neon serverless. Schema in `src/db/schema.ts`. Amounts stored as integer cents (`amountMinor`). Migrations via `pnpm db:push`.

## Commands

```bash
pnpm dev          # dev server
pnpm build        # production build
pnpm db:push      # push schema changes
pnpm db:studio    # Drizzle Studio
```
