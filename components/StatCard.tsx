import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string;
  sub?: string;
  positive?: boolean;
  negative?: boolean;
}

export function StatCard({ label, value, sub, positive, negative }: Props) {
  return (
    <div className="fin-panel p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_20px_50px_rgb(99_102_241_/_0.11)]">
      <p className="fin-label mb-3">{label}</p>
      <p className={cn(
        "text-2xl font-semibold tracking-tight",
        positive && "text-emerald-600",
        negative && "text-red-600",
        !positive && !negative && "text-slate-950",
      )}>
        {value}
      </p>
      {sub && <p className={cn("mt-1.5 text-xs", positive ? "text-emerald-600/75" : negative ? "text-red-600/75" : "text-slate-500")}>{sub}</p>}
    </div>
  );
}
