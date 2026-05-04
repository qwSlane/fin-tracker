import { api } from "@/lib/api";
import { fmt, healthBg, healthColor } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { AssetIcon } from "@/components/AssetIcon";
import { UpsertFluidForm } from "./UpsertFluidForm";
import { FluidChainPositions } from "./FluidChainPositions";

export const revalidate = 0;

export default async function FluidPage() {
  let positions: Awaited<ReturnType<typeof api.fluid.list>> = [];
  try {
    positions = await api.fluid.list();
  } catch { /* backend offline */ }

  return (
    <div className="fin-page max-w-4xl space-y-7">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-950">Fluid</h1>
          <p className="mt-1 text-[13px] text-slate-500">fluid.io lending positions</p>
        </div>
        <UpsertFluidForm />
      </div>

      <div className="space-y-4">
        {positions.map((pos) => {
          const pct = Math.min((pos.Ratio / pos.LiqThreshold) * 100, 100);
          const margin = ((pos.LiqThreshold - pos.Ratio) * 100).toFixed(2);

          return (
            <div key={pos.ID} className={cn("rounded-2xl border p-6 shadow-sm", healthBg(pos.Ratio, pos.LiqThreshold))}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <AssetIcon asset={pos.Asset} size={28} />
                    <span className="text-lg font-semibold">{pos.Asset}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Updated {new Date(pos.UpdatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span className={cn("text-lg font-mono font-semibold", healthColor(pos.Ratio, pos.LiqThreshold))}>
                    {pos.Ratio.toFixed(4)}
                  </span>
                  <p className="text-xs text-slate-500">/ {pos.LiqThreshold} threshold</p>
                </div>
              </div>

              <div className="mb-5 h-1.5 w-full rounded-full bg-white/75">
                <div className="h-1.5 rounded-full bg-current transition-all" style={{ width: `${pct}%` }} />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-[13px]">
                <div>
                  <p className="mb-1 text-[11px] text-slate-500">Collateral</p>
                  <p className="font-medium tabular-nums">{pos.CollateralAmount.toFixed(6)}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-slate-500">Debt</p>
                  <p className="font-medium">{fmt.usd(pos.DebtUSD)}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-slate-500">Liq price</p>
                  <p className="font-medium text-red-600">{fmt.usd(pos.LiqPrice)}</p>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-slate-500">Safety margin</p>
                  <p className={cn("font-medium", healthColor(pos.Ratio, pos.LiqThreshold))}>{margin}%</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <FluidChainPositions />

      {positions.length === 0 && (
        <p className="py-14 text-center text-sm text-slate-400">No Fluid positions yet</p>
      )}
    </div>
  );
}
