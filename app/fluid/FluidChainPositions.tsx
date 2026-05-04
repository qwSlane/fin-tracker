"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api, type FluidVaultPosition } from "@/lib/api";
import { useWallet } from "@/lib/wallet";
import { fmt, cn, healthBg, healthColor } from "@/lib/utils";

export function FluidChainPositions() {
  const { address } = useWallet();
  const [positions, setPositions] = useState<FluidVaultPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!address) return;
    setLoading(true);
    setError("");
    api.chain.fluid(address)
      .then((p) => setPositions(p ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load Fluid positions"))
      .finally(() => setLoading(false));
  }, [address]);

  if (!address) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
        <Loader2 size={14} className="animate-spin" /> Loading Fluid positions...
      </div>
    );
  }

  if (error) {
    return <p className="py-4 text-sm text-red-600">{error}</p>;
  }

  if (positions.length === 0) return null;

  return (
    <div className="space-y-4">
      <p className="fin-label">On-chain (Fluid.io)</p>
      {positions.map((pos) => {
        const pct = pos.liquidation_ratio > 0
          ? Math.min((pos.ratio / pos.liquidation_ratio) * 100, 100)
          : 0;

        return (
          <div key={pos.vault_id} className={cn("rounded-2xl border p-6 shadow-sm", healthBg(pos.ratio, pos.liquidation_ratio))}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-lg font-semibold">{pos.collateral_token}</span>
                <p className="mt-0.5 text-xs text-slate-500">{pos.vault_name}</p>
              </div>
              <div className="text-right">
                <span className={cn("text-lg font-mono font-semibold", healthColor(pos.ratio, pos.liquidation_ratio))}>
                  {pos.ratio.toFixed(4)}
                </span>
                <p className="text-xs text-slate-500">/ {pos.liquidation_ratio.toFixed(4)} threshold</p>
              </div>
            </div>

            <div className="mb-5 h-1.5 w-full rounded-full bg-white/75">
              <div className="h-1.5 rounded-full bg-current transition-all" style={{ width: `${pct}%` }} />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-[13px]">
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Collateral</p>
                <p className="font-medium tabular-nums">{fmt.crypto(pos.collateral_amount, 6)} {pos.collateral_token}</p>
              </div>
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Debt</p>
                <p className="font-medium">{fmt.crypto(pos.debt_amount, 2)} {pos.debt_token}</p>
              </div>
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Liq price</p>
                <p className="font-medium text-red-600">{fmt.usd(pos.liquidation_price)}</p>
              </div>
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Safety margin</p>
                <p className={cn("font-medium", healthColor(pos.ratio, pos.liquidation_ratio))}>
                  {((pos.liquidation_ratio - pos.ratio) * 100).toFixed(2)}%
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
