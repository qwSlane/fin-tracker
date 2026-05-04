import { api } from "@/lib/api";
import { fmt } from "@/lib/utils";
import { AllocationChart } from "@/components/AllocationChart";
import { AssetIcon } from "@/components/AssetIcon";
import { FluidWidget } from "@/components/FluidWidget";

export const revalidate = 0;

export default async function DashboardPage() {
  let summary;
  try {
    summary = await api.portfolio();
  } catch {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Backend offline — start the API server
      </div>
    );
  }

  const pnlPositive = summary.PnLUSD >= 0;
  const allocation = [
    { name: "BTC", value: summary.BTCValueUSD, color: "#f59e0b" },
    { name: "ETH", value: summary.ETHValueUSD, color: "#818cf8" },
    { name: "USDT", value: summary.USDTValueUSD, color: "#10b981" },
    { name: "USDC", value: summary.USDCValueUSD, color: "#2563eb" },
    { name: "Other Stable", value: summary.LegacyStableValueUSD, color: "#14b8a6" },
  ];
  const holdings = [
    {
      label: "Bitcoin",
      short: "BTC",
      value: summary.BTCValueUSD,
      amount: summary.BTCAmount,
      decimals: 6,
      color: "text-amber-600",
    },
    {
      label: "Ethereum",
      short: "ETH",
      value: summary.ETHValueUSD,
      amount: summary.ETHAmount,
      decimals: 4,
      color: "text-indigo-600",
    },
    {
      label: "Tether",
      short: "USDT",
      value: summary.USDTValueUSD,
      amount: summary.USDTAmount,
      decimals: 2,
      color: "text-emerald-600",
    },
    {
      label: "USD Coin",
      short: "USDC",
      value: summary.USDCValueUSD,
      amount: summary.USDCAmount,
      decimals: 2,
      color: "text-sky-600",
    },
    {
      label: "Other Stable",
      short: "STABLE",
      value: summary.LegacyStableValueUSD,
      amount: summary.LegacyStableAmount,
      decimals: 2,
      color: "text-teal-600",
    },
  ].filter((holding) => holding.value > 0 || holding.amount > 0);

  return (
    <div className="fin-page space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-950">Overview</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            BTC <span className="font-medium text-slate-800">{fmt.usd(summary.Prices.BTC)}</span>
            <span className="mx-2 text-slate-300">·</span>
            ETH <span className="font-medium text-slate-800">{fmt.usd(summary.Prices.ETH)}</span>
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white">
        <div className="border-b border-slate-200 bg-slate-50/90 px-5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Portfolio summary</p>
        </div>
        <div className="grid gap-y-5 px-5 py-5 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">Total</p>
            <p className="mt-1 text-[28px] font-semibold tracking-tight text-slate-950">{fmt.usd(summary.TotalUSD)}</p>
            <p className="mt-1 text-xs text-slate-500">Current portfolio value</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">Invested</p>
            <p className="mt-1 text-[28px] font-semibold tracking-tight text-slate-950">{fmt.usd(summary.InvestedUSD)}</p>
            <p className="mt-1 text-xs text-slate-500">Capital deployed</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">P&amp;L</p>
            <p className={`mt-1 text-[28px] font-semibold tracking-tight ${pnlPositive ? "text-emerald-600" : "text-red-600"}`}>{fmt.pnlSign(summary.PnLUSD)}</p>
            <p className={`mt-1 text-xs ${pnlPositive ? "text-emerald-600/75" : "text-red-600/75"}`}>{fmt.pct(summary.PnLPercent)}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">Return</p>
            <p className={`mt-1 text-[28px] font-semibold tracking-tight ${pnlPositive ? "text-emerald-600" : "text-red-600"}`}>{fmt.pct(summary.PnLPercent)}</p>
            <p className="mt-1 text-xs text-slate-500">Relative performance</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_360px]">
        <AllocationChart segments={allocation} />

        <div className="space-y-4">
          <div className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white">
            <div className="border-b border-slate-200 bg-slate-50/90 px-5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Holdings</p>
            </div>
            <div className="space-y-4">
              {holdings.map((holding, index) => (
                <div key={holding.short} className="px-5 py-4">
                  <div className="mb-1 flex justify-between items-baseline">
                    <div className="flex items-center gap-2">
                      <AssetIcon asset={holding.short} size={24} />
                      <span className={`text-[13px] font-semibold ${holding.color}`}>{holding.label}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-950">{fmt.usd(holding.value)}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {fmt.crypto(holding.amount, holding.decimals)} {holding.short}
                  </p>
                  {index < holdings.length - 1 ? <div className="mt-4 h-px bg-slate-100" /> : null}
                </div>
              ))}
            </div>
          </div>

          {summary.FluidPositions?.length ? (
            <FluidWidget positions={summary.FluidPositions} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
