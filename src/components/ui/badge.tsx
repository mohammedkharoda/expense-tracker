import * as React from "react";

import { cn } from "@/utils/cn";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 shrink-0 items-center whitespace-nowrap rounded-md border border-moss-200 bg-moss-50 px-2.5 text-xs font-medium leading-none text-ink-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-100",
        className,
      )}
      {...props}
    />
  );
}
