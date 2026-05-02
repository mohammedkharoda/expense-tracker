import Link from "next/link";
import type { LayoutDashboard } from "lucide-react";
import { cn } from "@/utils/cn";

export function MobileNavLink({
  active,
  href,
  icon: Icon,
  label,
}: {
  active?: boolean;
  href: string;
  icon: typeof LayoutDashboard;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "grid h-12 place-items-center rounded-md text-[10px] font-medium text-ink-500 dark:text-stone-400",
        active && "bg-moss-100 text-ink-950 dark:bg-white/10 dark:text-stone-50",
      )}
    >
      <Icon size={18} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
