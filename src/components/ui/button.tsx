import * as React from "react";
import { type VariantProps, cva } from "class-variance-authority";

import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "motion-press inline-flex h-11 items-center justify-center gap-2 rounded-[var(--control-radius)] px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900/20 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-sage-600 text-white hover:bg-sage-500 dark:bg-moss-100 dark:text-ink-950 dark:hover:bg-white",
        secondary: "border border-earth-200 bg-earth-50 text-ink-800 hover:bg-moss-50 dark:border-white/10 dark:bg-white/5 dark:text-stone-50 dark:hover:bg-white/10",
        ghost: "text-ink-700 hover:bg-moss-50 dark:text-stone-50 dark:hover:bg-white/10",
        accent: "bg-clay-500 text-white hover:bg-clay-500/90 dark:bg-clay-100 dark:text-ink-950 dark:hover:bg-clay-50",
      },
      size: {
        default: "h-11 px-4",
        icon: "h-11 w-11 px-0",
        sm: "h-10 px-3 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ asChild, className, variant, size, ...props }: ButtonProps) {
  if (asChild && React.isValidElement<{ className?: string }>(props.children)) {
    return React.cloneElement(props.children, {
      className: cn(buttonVariants({ variant, size, className }), props.children.props.className),
    });
  }

  return <button className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
