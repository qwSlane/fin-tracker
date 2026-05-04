"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";
import { api, type UniswapPosition } from "@/lib/api";
import { useWallet } from "@/lib/wallet";
import { fmt } from "@/lib/utils";
import { AssetIcon } from "@/components/AssetIcon";
import { PoolProtocolBadge } from "./PoolProtocolBadge";
import { PoolRangeBar } from "./PoolRangeBar";

const STABLE_TOKENS = new Set(["USDC", "USDT", "STABLE"]);

function positionURL(id: string) {
  return `https://app.uniswap.org/positions/v3/arbitrum/${id}`;
}

function tokenPrice(symbol: string, prices: { BTC: number; ETH: number }) {
  if (symbol === "BTC") return prices.BTC;
  if (symbol === "ETH") return prices.ETH;
  if (STABLE_TOKENS.has(symbol)) return 1;
  return 0;
}

function estimateEntryPrice(
  pos: UniswapPosition,
  investedUSD: number | null,
  prices: { BTC: number; ETH: number },
) {
  if (investedUSD === null) return null;

  if (STABLE_TOKENS.has(pos.token1)) {
    const stableValue = pos.deposited_token1 * tokenPrice(pos.token1, prices);
    if (pos.deposited_token0 <= 0) return null;
    const implied = (investedUSD - stableValue) / pos.deposited_token0;
    return Number.isFinite(implied) && implied > 0 ? implied : null;
  }

  if (STABLE_TOKENS.has(pos.token0)) {
    const stableValue = pos.deposited_token0 * tokenPrice(pos.token0, prices);
    if (pos.deposited_token1 <= 0) return null;
    const implied = (investedUSD - stableValue) / pos.deposited_token1;
    return Number.isFinite(implied) && implied > 0 ? implied : null;
  }

  return null;
}

export function UniswapPositions({
  savedPositionURLs,
  trackedPools,
}: {
  savedPositionURLs: string[];
  trackedPools: { id: string; pooledUSD: number; openedAt: string }[];
}) {
  const router = useRouter();
  const { address } = useWallet();
  const [positions, setPositions] = useState<UniswapPosition[]>([]);
  const [prices, setPrices] = useState({ BTC: 0, ETH: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [savedIds, setSavedIds] = useState(() => new Set<string>());
  const trackedPoolByID = new Map(trackedPools.map((pool) => [pool.id, pool]));

  useEffect(() => {
    if (!address) return;
    setLoading(true);
    setError("");
    Promise.all([api.chain.uniswap(address), api.prices()])
      .then(([p, latestPrices]) => {
        setPositions(p ?? []);
        setPrices(latestPrices);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load Uniswap positions"))
      .finally(() => setLoading(false));
  }, [address]);

  useEffect(() => {
    const onRefresh = () => {
      if (!address) return;
      setLoading(true);
      setError("");
      Promise.all([api.chain.uniswap(address), api.prices()])
        .then(([p, latestPrices]) => {
          setPositions(p ?? []);
          setPrices(latestPrices);
        })
        .catch((e) => setError(e instanceof Error ? e.message : "Failed to load Uniswap positions"))
        .finally(() => setLoading(false));
    };
    window.addEventListener("fin:pools-refresh", onRefresh);
    return () => window.removeEventListener("fin:pools-refresh", onRefresh);
  }, [address]);

  useEffect(() => {
    setSavedIds(new Set(savedPositionURLs.map((url) => url.split("/").pop()).filter(Boolean) as string[]));
  }, [savedPositionURLs]);

  async function trackPosition(pos: UniswapPosition) {
    const url = positionURL(pos.id);
    setSavingId(pos.id);
    setError("");
    try {
      await api.pools.create({
        Name: `${pos.token0}/${pos.token1}`,
        Network: "Arbitrum",
        Pair: `${pos.token0}/${pos.token1}`,
        FeeTier: pos.fee_tier,
        RangeLower: pos.price_lower,
        RangeUpper: pos.price_upper,
        PooledUSD:
          pos.deposited_token0 * tokenPrice(pos.token0, prices) +
          pos.deposited_token1 * tokenPrice(pos.token1, prices),
        PositionURL: url,
        OpenedAt: new Date().toISOString().slice(0, 10),
      });
      setSavedIds((current) => new Set(current).add(pos.id));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save pool");
    } finally {
      setSavingId("");
    }
  }

  if (!address) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
        <Loader2 size={14} className="animate-spin" /> Loading Uniswap positions...
      </div>
    );
  }

  if (error) {
    return <p className="py-4 text-sm text-red-600">{error}</p>;
  }

  if (positions.length === 0) return null;

  const trackedPositions = positions.filter((pos) => savedIds.has(pos.id) || trackedPoolByID.has(pos.id));
  const availablePositions = positions.filter((pos) => !savedIds.has(pos.id) && !trackedPoolByID.has(pos.id));

  return (
    <div className="space-y-6">
      {trackedPositions.length > 0 && (
        <div className="space-y-3">
          <p className="fin-label">Active</p>
          {trackedPositions.map((pos) => {
            const inRange = pos.current_tick >= pos.tick_lower && pos.current_tick <= pos.tick_upper;
            const currentPrice = STABLE_TOKENS.has(pos.token1) ? tokenPrice(pos.token0, prices) : 0;
            const feeUSD =
              pos.collected_fees_token0 * tokenPrice(pos.token0, prices) +
              pos.collected_fees_token1 * tokenPrice(pos.token1, prices);
            const currentPooledUSD =
              pos.deposited_token0 * tokenPrice(pos.token0, prices) +
              pos.deposited_token1 * tokenPrice(pos.token1, prices) +
              feeUSD;
            const trackedPool = trackedPoolByID.get(pos.id);
            const investedUSD = trackedPool?.pooledUSD ?? null;
            const pnlUSD = investedUSD !== null ? currentPooledUSD - investedUSD : null;
            const pnlPositive = (pnlUSD ?? 0) >= 0;
            const entryPrice = estimateEntryPrice(pos, investedUSD, prices);

            return (
              <div key={pos.id} className="fin-panel p-5">
                <div className="flex gap-4">
                  <div className="flex shrink-0 items-center">
                    <PoolProtocolBadge protocol="uniswap" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div className="relative h-8 w-9">
                            <AssetIcon asset={pos.token0} size={24} className="absolute left-0 top-0 border-2 border-white" />
                            <AssetIcon asset={pos.token1} size={24} className="absolute bottom-0 right-0 border-2 border-white" />
                          </div>
                          <span className="text-[15px] font-semibold text-slate-950">
                            {pos.token0}/{pos.token1}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 ring-1 ring-indigo-200">
                            {pos.fee_tier}%
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${inRange ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"}`}>
                            {inRange ? "in range" : "out of range"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Arbitrum ·{" "}
                          <a
                            href={positionURL(pos.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-900 hover:decoration-slate-500"
                          >
                            Position #{pos.id}
                          </a>
                        </p>
                      </div>
                      <div className="flex items-center gap-5">
                        <div className="flex items-center gap-2 text-right">
                          <span className="text-[11px] text-slate-500">P&amp;L</span>
                          <p className={`text-[16px] font-semibold tabular-nums ${pnlPositive ? "text-emerald-600" : "text-red-600"}`}>
                            {investedUSD !== null ? `${pnlPositive ? "+" : "-"}${fmt.usd(Math.abs(pnlUSD ?? 0))}` : "—"}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          <Check size={12} />
                          Tracked
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-[minmax(220px,0.85fr)_minmax(0,1.8fr)]">
                      <div className="px-1 py-2">
                        <p className="mb-1 text-[11px] text-slate-500">Range</p>
                        <PoolRangeBar lower={pos.price_lower} upper={pos.price_upper} current={currentPrice} entry={entryPrice} />
                        {investedUSD !== null ? (
                          <div className="mt-5 flex items-center justify-between text-[12px]">
                            <span className="text-slate-500">Invested</span>
                            <span className="font-semibold tabular-nums text-slate-900">{fmt.usd(investedUSD)}</span>
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-[92px_minmax(0,1fr)_minmax(0,1fr)_minmax(120px,0.9fr)] items-center gap-4 border-b border-slate-200/80 pb-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Position</p>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token0}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.deposited_token0, 6)}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token1}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.deposited_token1, 6)}</p>
                          </div>
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] text-slate-500">Pooled now</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.usd(currentPooledUSD)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[92px_minmax(0,1fr)_minmax(0,1fr)_minmax(120px,0.9fr)] items-center gap-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Fees</p>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token0}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.collected_fees_token0, 6)}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token1}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.collected_fees_token1, 6)}</p>
                          </div>
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] text-slate-500">Total now</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.usd(feeUSD)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {availablePositions.length > 0 && (
        <div className="space-y-3">
          <p className="fin-label">Uniswap V3 (on-chain)</p>
          {availablePositions.map((pos) => {
            const inRange = pos.current_tick >= pos.tick_lower && pos.current_tick <= pos.tick_upper;
            const currentPrice = STABLE_TOKENS.has(pos.token1) ? tokenPrice(pos.token0, prices) : 0;
            const feeUSD =
              pos.collected_fees_token0 * tokenPrice(pos.token0, prices) +
              pos.collected_fees_token1 * tokenPrice(pos.token1, prices);
            const currentPooledUSD =
              pos.deposited_token0 * tokenPrice(pos.token0, prices) +
              pos.deposited_token1 * tokenPrice(pos.token1, prices) +
              feeUSD;

            return (
              <div key={pos.id} className="fin-panel p-5">
                <div className="flex gap-4">
                  <div className="flex shrink-0 items-center">
                    <PoolProtocolBadge protocol="uniswap" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div className="relative h-8 w-9">
                            <AssetIcon asset={pos.token0} size={24} className="absolute left-0 top-0 border-2 border-white" />
                            <AssetIcon asset={pos.token1} size={24} className="absolute bottom-0 right-0 border-2 border-white" />
                          </div>
                          <span className="text-[15px] font-semibold text-slate-950">
                            {pos.token0}/{pos.token1}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 ring-1 ring-indigo-200">
                            {pos.fee_tier}%
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${inRange ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-red-50 text-red-700 ring-1 ring-red-200"}`}>
                            {inRange ? "in range" : "out of range"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Arbitrum ·{" "}
                          <a
                            href={positionURL(pos.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-900 hover:decoration-slate-500"
                          >
                            Position #{pos.id}
                          </a>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => trackPosition(pos)}
                        disabled={savingId === pos.id}
                        className="fin-button fin-button-primary h-8 px-3 text-xs disabled:opacity-50"
                      >
                        {savingId === pos.id ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                        {savingId === pos.id ? "Saving..." : "Track Pool"}
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-[minmax(220px,0.85fr)_minmax(0,1.8fr)]">
                      <div className="px-1 py-2">
                        <p className="mb-1 text-[11px] text-slate-500">Range</p>
                        <PoolRangeBar lower={pos.price_lower} upper={pos.price_upper} current={currentPrice} />
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-[92px_minmax(0,1fr)_minmax(0,1fr)_minmax(120px,0.9fr)] items-center gap-4 border-b border-slate-200/80 pb-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Position</p>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token0}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.deposited_token0, 6)}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token1}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.deposited_token1, 6)}</p>
                          </div>
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] text-slate-500">Pooled now</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.usd(currentPooledUSD)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[92px_minmax(0,1fr)_minmax(0,1fr)_minmax(120px,0.9fr)] items-center gap-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Fees</p>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token0}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.collected_fees_token0, 6)}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">{pos.token1}</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.crypto(pos.collected_fees_token1, 6)}</p>
                          </div>
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] text-slate-500">Total now</p>
                            <p className="text-[16px] font-semibold tabular-nums tracking-tight text-slate-900">{fmt.usd(feeUSD)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
