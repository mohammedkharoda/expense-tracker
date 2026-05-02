"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/utils/cn";

type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col gap-4",
        month: "flex flex-col gap-4",
        month_caption: "flex justify-center items-center relative h-7",
        caption_label: "text-sm font-medium",
        nav: "absolute inset-x-1 top-0 flex items-center justify-between pointer-events-none",
        button_previous: "pointer-events-auto h-7 w-7 inline-flex items-center justify-center rounded-md opacity-60 hover:opacity-100 hover:bg-earth-100 dark:hover:bg-white/10 transition-colors",
        button_next: "pointer-events-auto h-7 w-7 inline-flex items-center justify-center rounded-md opacity-60 hover:opacity-100 hover:bg-earth-100 dark:hover:bg-white/10 transition-colors",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-8 text-center text-[0.75rem] font-normal text-ink-500 dark:text-stone-400",
        weeks: "flex flex-col gap-1 mt-2",
        week: "flex",
        day: "p-0 text-center text-sm relative",
        day_button: cn(
          "h-8 w-8 inline-flex items-center justify-center rounded-md text-sm font-normal transition-colors",
          "hover:bg-earth-100 dark:hover:bg-white/10",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900",
        ),
        selected: "[&>button]:bg-ink-900 [&>button]:text-earth-50 [&>button]:hover:bg-ink-800 dark:[&>button]:bg-stone-100 dark:[&>button]:text-ink-900",
        today: "[&>button]:bg-earth-100 [&>button]:font-semibold dark:[&>button]:bg-white/10",
        outside: "opacity-30",
        disabled: "opacity-30 [&>button]:cursor-not-allowed",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />,
      }}
      {...props}
    />
  );
}

export { Calendar };
