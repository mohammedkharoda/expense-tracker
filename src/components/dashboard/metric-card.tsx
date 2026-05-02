import { Card, CardContent } from "@/components/ui/card";

export function MetricCard({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: string }) {
  return (
    <Card className={`overflow-hidden rounded-[28px] border-white/70 bg-white/82 shadow-[0_20px_44px_rgba(72,38,111,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none ${tone}`}>
      <CardContent className="p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-400 dark:text-stone-500">{label}</p>
        <p className="mt-3 truncate text-[1.9rem] font-semibold tracking-tight text-ink-950 dark:text-stone-50">{value}</p>
        <p className="mt-2 text-xs leading-5 text-ink-500 dark:text-stone-400">{detail}</p>
      </CardContent>
    </Card>
  );
}
