ALTER TABLE "categories" ALTER COLUMN "color" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "color" SET DEFAULT 'bg-moss-100 text-moss-500 dark:bg-moss-100/15 dark:text-moss-100';--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "icon_key" varchar(48);--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "fill" varchar(32) DEFAULT '#647a52' NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "icon_key" varchar(48);
