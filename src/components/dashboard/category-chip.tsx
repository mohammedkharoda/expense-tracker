import { cn } from "@/utils/cn";
import { iconMap } from "@/utils/icons";
import type { Category } from "@/types/expense";

export function CategoryChip({ category }: { category: Category }) {
  const Icon = category.iconKey ? iconMap[category.iconKey] : null;
  const fallbackLetter = category.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl shadow-sm", category.color)}>
        {Icon ? <Icon size={16} /> : <span className="text-xs font-semibold uppercase">{fallbackLetter}</span>}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink-950 dark:text-stone-50">{category.name}</p>
        <p className="text-xs capitalize text-ink-500 dark:text-stone-400">{category.kind}</p>
      </div>
    </div>
  );
}
