import { FluidPosition } from "@/lib/api";
import { healthBg, healthColor, fmt } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Props {
  positions: FluidPosition[];
}

export function FluidWidget({ positions }: Props) {
  if (!positions?.length) return null;

  return (
    <div className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white">
      <div className="border-b border-slate-200 bg-slate-50/90 px-5 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Fluid</p>
      </div>
      <div className="space-y-3 px-5 py-5">
        {positions.map((pos) => {
          const pct = Math.min((pos.Ratio / pos.LiqThreshold) * 100, 100);
          return (
            <div key={pos.ID} className={cn("rounded-xl border p-3.5", healthBg(pos.Ratio, pos.LiqThreshold))}>
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-sm font-semibold">{pos.Asset}</span>
                <span className={cn("text-xs font-mono", healthColor(pos.Ratio, pos.LiqThreshold))}>
                  {pos.Ratio.toFixed(4)} <span className="text-slate-500">/ {pos.LiqThreshold}</span>
                </span>
              </div>
              <div className="mb-3 h-1 w-full rounded-full bg-white/70">
                <div className="h-1 rounded-full bg-current transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Debt {fmt.usd(pos.DebtUSD)}</span>
                <span className="text-red-600/75">Liq {fmt.usd(pos.LiqPrice)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
