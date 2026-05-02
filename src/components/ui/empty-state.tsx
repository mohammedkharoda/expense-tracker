import Link from "next/link";
import { Plus, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/utils/cn";

export function EmptyState({
  actionHref,
  actionLabel,
  compact,
  description,
  disabled,
  title,
}: {
  actionHref: string;
  actionLabel: string;
  compact?: boolean;
  description: string;
  disabled?: boolean;
  title: string;
}) {
  return (
    <Card className="overflow-hidden rounded-[32px] border-white/70 bg-white/82 shadow-[0_28px_70px_rgba(72,38,111,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none">
      <CardContent className={cn("grid place-items-center bg-[radial-gradient(circle_at_top,rgba(126,58,242,0.12),transparent_36%),linear-gradient(180deg,rgba(255,255,255,0.72),rgba(250,243,255,0.48))] text-center dark:bg-[radial-gradient(circle_at_top,rgba(126,58,242,0.15),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))]", compact ? "min-h-44 p-6" : "min-h-72 p-8")}>
        <div>
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/90 text-violet-600 shadow-sm ring-1 ring-violet-100 dark:bg-white/10 dark:text-stone-100 dark:ring-white/10">
            <Sprout size={20} />
          </div>
          <p className="mt-4 text-base font-semibold text-ink-950 dark:text-stone-50">{title}</p>
          <p className="mt-2 max-w-sm text-sm leading-6 text-ink-500 dark:text-stone-400">{description}</p>
          {disabled ? (
            <Button className="mt-5 rounded-2xl" disabled size="sm">
              <Plus size={15} />
              {actionLabel}
            </Button>
          ) : (
            <Button asChild className="mt-5 rounded-2xl" size="sm">
              <Link href={actionHref}>
                <Plus size={15} />
                {actionLabel}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
