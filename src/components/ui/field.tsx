export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-xs font-medium text-ink-500 dark:text-stone-400">
      {label}
      {children}
    </label>
  );
}
