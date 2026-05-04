import { api } from "@/lib/api";
import { AssetIcon } from "@/components/AssetIcon";
import { fmt } from "@/lib/utils";
import { ExternalLink } from "lucide-react";
import { CreatePoolForm } from "./CreatePoolForm";
import { PoolRangeBar } from "./PoolRangeBar";
import { isUniswapPool, PoolProtocolBadge } from "./PoolProtocolBadge";
import { PoolsRefreshButton } from "./PoolsRefreshButton";
import { UniswapPositions } from "./UniswapPositions";

export const revalidate = 0;

function parsePair(pair: string) {
  const [token0 = "", token1 = ""] = pair.split("/");
  return { token0, token1 };
}

export default async function PoolsPage() {
  let pools: Awaited<ReturnType<typeof api.pools.list>> = [];
  let prices = { BTC: 0, ETH: 0 };
  try {
    [pools, prices] = await Promise.all([api.pools.list(), api.prices()]);
  } catch { /* backend offline */ }

  const ethPrice = prices.ETH;
  const active = pools.filter((p) => p.Status === "active");
  const activeDisplay = active.filter((pool) => !(isUniswapPool(pool) && pool.PositionURL));
  const closed = pools.filter((p) => p.Status === "closed");
  const savedPositionURLs = pools.map((p) => p.PositionURL).filter(Boolean);
  const trackedUniswapPools = pools
    .filter((pool) => isUniswapPool(pool) && pool.PositionURL)
    .map((pool) => ({
      id: pool.PositionURL.split("/").pop() ?? "",
      pooledUSD: pool.PooledUSD,
      openedAt: pool.OpenedAt,
    }))
    .filter((pool) => pool.id);

  return (
    <div className="fin-page space-y-7">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-950">Pools</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {active.length} active · {closed.length} closed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PoolsRefreshButton />
          <CreatePoolForm />
        </div>
      </div>

      {activeDisplay.length > 0 && (
        <div className="space-y-3">
          <p className="fin-label">Active</p>
          {activeDisplay.map((pool) => {
            const inRange = ethPrice > 0 && ethPrice >= pool.RangeLower && ethPrice <= pool.RangeUpper;
            const protocol = isUniswapPool(pool) ? "uniswap" : null;
            const title = protocol === "uniswap" ? pool.Pair : pool.Name;
            const { token0, token1 } = parsePair(pool.Pair);
            return (
              <div key={pool.ID} className="fin-panel p-5">
                <div className="flex gap-4">
                  {protocol ? (
                    <div className="flex shrink-0 items-center">
                      <PoolProtocolBadge protocol={protocol} />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="mb-5 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {protocol ? (
                            <div className="relative h-8 w-9">
                              <AssetIcon asset={token0} size={24} className="absolute left-0 top-0 border-2 border-white" />
                              <AssetIcon asset={token1} size={24} className="absolute bottom-0 right-0 border-2 border-white" />
                            </div>
                          ) : null}
                          <span className="text-[17px] font-semibold tracking-tight text-slate-950">{title}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${inRange ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"}`}>
                            {inRange ? "in range" : "out of range"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-slate-500">{pool.Network} · {pool.Pair} · {pool.FeeTier}% fee</p>
                      </div>
                      {pool.PositionURL && (
                        <a href={pool.PositionURL} target="_blank" rel="noopener noreferrer" className="mt-0.5 text-slate-400 transition-colors hover:text-indigo-600">
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]">
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Range</p>
                        <PoolRangeBar lower={pool.RangeLower} upper={pool.RangeUpper} current={ethPrice} />
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Pooled</p>
                        <p className="text-[20px] font-semibold tracking-tight text-slate-950">{fmt.usd(pool.PooledUSD)}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Since</p>
                        <p className="text-[16px] font-semibold tracking-tight text-slate-900">{pool.OpenedAt.slice(0, 10)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {closed.length > 0 && (
        <div className="space-y-3">
          <p className="fin-label">Closed</p>
          {closed.map((pool) => {
            const protocol = isUniswapPool(pool) ? "uniswap" : null;
            const title = protocol === "uniswap" ? pool.Pair : pool.Name;
            const { token0, token1 } = parsePair(pool.Pair);
            return (
              <div key={pool.ID} className="fin-panel-muted p-5 opacity-75">
                <div className="flex min-w-0 items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    {protocol ? (
                      <div className="flex shrink-0 items-center">
                        <PoolProtocolBadge protocol={protocol} />
                      </div>
                    ) : null}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {protocol ? (
                          <div className="relative h-8 w-9">
                            <AssetIcon asset={token0} size={24} className="absolute left-0 top-0 border-2 border-white" />
                            <AssetIcon asset={token1} size={24} className="absolute bottom-0 right-0 border-2 border-white" />
                          </div>
                        ) : null}
                        <span className="text-[15px] font-medium text-slate-700">{title}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{pool.Network} · {pool.Pair} · {pool.OpenedAt.slice(0, 10)} → {pool.ClosedAt?.slice(0, 10)}</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500">{fmt.usd(pool.PooledUSD)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <UniswapPositions savedPositionURLs={savedPositionURLs} trackedPools={trackedUniswapPools} />

      {pools.length === 0 && (
        <p className="py-14 text-center text-sm text-slate-400">No tracked pools yet</p>
      )}
    </div>
  );
}
