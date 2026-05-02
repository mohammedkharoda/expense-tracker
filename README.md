# Pastel Ledger

A mobile-first PWA expense tracker built with Next.js, TypeScript, Tailwind CSS, shadcn-style UI primitives, Drizzle ORM, and Neon Postgres.

## Stack

- Next.js 16 App Router
- TypeScript
- Tailwind CSS 4
- Drizzle ORM
- Neon Postgres
- Recharts
- lucide-react
- Zod

## Features

- Dashboard with balance, income, expenses, net worth, budgets, and reports
- Accounts, categories, recent transactions, recurring payments, and insights
- INR as the default currency with multi-currency display support
- Pastel light and dark themes
- Responsive desktop sidebar and mobile bottom navigation
- PWA manifest, app icon, service worker, and offline route
- Drizzle schema for users, accounts, categories, transactions, tags, budgets, recurring transactions, and future receipt attachments

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`.

## Database

Set `DATABASE_URL` in `.env.local` with your Neon Postgres connection string.

```bash
pnpm db:generate
pnpm db:push
pnpm db:studio
```

## Auth Direction

The schema keeps `users.auth_provider_id` so Neon Auth, Better Auth, or another provider can own login while app data remains tied to the authenticated user. Neon Auth is the preferred next integration once the Neon project credentials are available.
