"use client";

import { useEffect, useRef, useState } from "react";
import { Calculator } from "lucide-react";
import { cn } from "@/utils/cn";
import { evalExpr } from "@/utils/expr";

const CALC_KEYS = [
  ["C", "←", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "-"],
  ["1", "2", "3", "+"],
  ["0", ".", "="],
] as const;

export function CalcInput({
  value,
  onChange,
  disabled,
  placeholder,
  name,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  name?: string;
}) {
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setExpr(value); }, [value]);

  useEffect(() => {
    if (!open) return;
    function outside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  function handleKey(key: string) {
    if (key === "C") { const v = ""; setExpr(v); onChange(v); return; }
    if (key === "←") { const v = expr.slice(0, -1); setExpr(v); onChange(v); return; }
    if (key === "=") {
      const result = String(evalExpr(expr));
      setExpr(result); onChange(result); setOpen(false);
      return;
    }
    const next = expr + key;
    setExpr(next);
    onChange(next);
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex">
        <input
          name={name}
          type="text"
          inputMode="decimal"
          required
          disabled={disabled}
          placeholder={placeholder ?? "0"}
          value={expr}
          onChange={(e) => { setExpr(e.target.value); onChange(e.target.value); }}
          className="form-control pr-9"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:text-ink-700 dark:text-stone-500 dark:hover:text-stone-200"
          title="Calculator"
        >
          <Calculator size={15} />
        </button>
      </div>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-56 rounded-xl border border-earth-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-ink-900">
          <div className="mb-2 min-h-8 rounded-md bg-earth-50 px-3 py-1.5 text-right font-mono text-sm text-ink-700 dark:bg-white/[0.05] dark:text-stone-200">
            {expr || "0"}
          </div>
          <div className="grid gap-1">
            {CALC_KEYS.map((row, ri) => (
              <div key={ri} className={cn("grid gap-1", row.length === 4 ? "grid-cols-4" : "grid-cols-3")}>
                {row.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKey(key)}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors",
                      key === "=" ? "col-span-1 bg-moss-500 text-white hover:bg-moss-600" :
                      key === "C" ? "bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400" :
                      "bg-earth-100 text-ink-700 hover:bg-earth-200 dark:bg-white/[0.06] dark:text-stone-200 dark:hover:bg-white/[0.12]",
                    )}
                  >
                    {key}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
