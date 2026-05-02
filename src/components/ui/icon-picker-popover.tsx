"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/utils/cn";
import { iconMap, type CategoryIconKey } from "@/utils/icons";

export function IconPickerPopover({
  value,
  onChange,
  disabled,
}: {
  value: "auto" | CategoryIconKey;
  onChange: (key: "auto" | CategoryIconKey) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const SelectedIcon = value !== "auto" ? iconMap[value] : null;
  const filtered = (Object.keys(iconMap) as CategoryIconKey[]).filter((k) =>
    k.toLowerCase().includes(search.toLowerCase()),
  );

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (!disabled) { setOpen((v) => !v); setSearch(""); } }}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md border border-earth-200 bg-earth-50 transition-colors hover:bg-earth-100 dark:border-white/10 dark:bg-[rgba(255,255,255,0.04)] dark:hover:bg-[rgba(255,255,255,0.08)]",
          open && "ring-2 ring-moss-400 ring-offset-1",
          disabled && "cursor-not-allowed opacity-50",
        )}
        title={value === "auto" ? "Auto (first letter)" : value}
      >
        {SelectedIcon ? <SelectedIcon size={16} /> : <span className="text-xs font-bold text-ink-400 dark:text-stone-500">A</span>}
      </button>
      {open && (
        <div className="surface-noise absolute left-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-earth-200 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-ink-900">
          <div className="mb-2 flex items-center gap-1.5 rounded-md border border-earth-200 bg-earth-50 px-2 dark:border-white/10 dark:bg-[rgba(255,255,255,0.04)]">
            <Search size={12} className="shrink-0 text-ink-400 dark:text-stone-500" />
            <input
              autoFocus
              type="text"
              placeholder="Filter icons…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent py-1.5 text-xs outline-none placeholder:text-ink-400 dark:placeholder:text-stone-500"
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            <div className="grid grid-cols-7 gap-0.5">
              {!search && (
                <button
                  type="button"
                  onClick={() => { onChange("auto"); setOpen(false); }}
                  title="Auto (first letter)"
                  className={cn(
                    "flex h-8 w-full items-center justify-center rounded-md text-xs font-bold transition-colors hover:bg-earth-100 dark:hover:bg-white/10",
                    value === "auto" && "bg-moss-100 text-moss-600 dark:bg-white/10 dark:text-stone-50",
                  )}
                >A</button>
              )}
              {filtered.map((key) => {
                const Icon = iconMap[key];
                return (
                  <button
                    key={key}
                    type="button"
                    title={key}
                    onClick={() => { onChange(key); setOpen(false); }}
                    className={cn(
                      "flex h-8 w-full items-center justify-center rounded-md transition-colors hover:bg-earth-100 dark:hover:bg-white/10",
                      value === key && "bg-moss-100 text-moss-600 dark:bg-white/10 dark:text-stone-50",
                    )}
                  >
                    <Icon size={15} />
                  </button>
                );
              })}
            </div>
            {filtered.length === 0 && (
              <p className="py-3 text-center text-xs text-ink-400 dark:text-stone-500">No icons match</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
