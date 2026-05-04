import { fmt } from "@/lib/utils";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function PoolRangeBar({
  lower,
  upper,
  current,
  entry,
}: {
  lower: number;
  upper: number;
  current: number;
  entry?: number | null;
}) {
  const hasCurrent = Number.isFinite(current) && current > 0 && upper > lower;
  const progress = hasCurrent ? clamp(((current - lower) / (upper - lower)) * 100, 0, 100) : 0;
  const inRange = hasCurrent && current >= lower && current <= upper;
  const hasEntry = typeof entry === "number" && Number.isFinite(entry) && entry > 0 && upper > lower;
  const entryProgress = hasEntry ? clamp(((entry - lower) / (upper - lower)) * 100, 0, 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between">
        <span className="text-[14px] font-semibold tracking-tight text-slate-800">{lower.toFixed(0)}</span>
        {hasCurrent && (
          <span className={`text-[15px] font-semibold tracking-tight ${inRange ? "text-slate-900" : "text-rose-700"}`}>
            {fmt.usd(current)}
          </span>
        )}
        <span className="text-[14px] font-semibold tracking-tight text-slate-800">{upper.toFixed(0)}</span>
      </div>
      <div className="relative h-1.5 overflow-visible rounded-full bg-slate-200">
        <div className="absolute inset-y-0 left-0 right-0 rounded-full bg-gradient-to-r from-[#59655a] via-[#7d9484] to-[#b6c8b8] opacity-95" />
        {hasEntry && (
          <div
            className="absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500"
            style={{ left: `${entryProgress}%` }}
          />
        )}
        {hasCurrent && (
          <div
            className={`absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border backdrop-blur-md ${inRange ? "border-black/75 bg-emerald-300/35" : "border-black/75 bg-rose-300/35"}`}
            style={{
              left: `${progress}%`,
              boxShadow: "0 1px 6px rgba(15, 23, 42, 0.18), inset 0 1px 0 rgba(255,255,255,0.45)",
            }}
          />
        )}
      </div>
    </div>
  );
}
