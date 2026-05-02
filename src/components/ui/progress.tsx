import * as React from "react";

import { cn } from "@/utils/cn";

type ProgressProps = React.HTMLAttributes<HTMLDivElement> & {
  value: number;
  indicatorClassName?: string;
};

export function Progress({ value, className, indicatorClassName, ...props }: ProgressProps) {
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-md bg-moss-100 dark:bg-white/10", className)}
      {...props}
    >
      <div
        className={cn("h-full rounded-md bg-fern-500 transition-all", indicatorClassName)}
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
}
