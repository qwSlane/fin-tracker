import { api } from "@/lib/api";
import { fmt } from "@/lib/utils";
import { AssetIcon } from "@/components/AssetIcon";
import { InvestmentForm } from "./InvestmentForm";
import { DeleteInvestmentButton } from "./DeleteInvestmentButton";

export const revalidate = 0;

export default async function InvestmentsPage() {
  let investments: Awaited<ReturnType<typeof api.investments.list>> = [];
  let prices = { BTC: 0, ETH: 0 };
  try {
    [investments, prices] = await Promise.all([api.investments.list(), api.prices()]);
  } catch { /* backend offline */ }

  const enriched = investments.map((inv) => {
    const currentPrice = inv.Asset === "BTC" ? prices.BTC : inv.Asset === "ETH" ? prices.ETH : 1;
    const amount = inv.AssetAmount > 0 ? inv.AssetAmount : inv.USDAmount;
    const currentValue = amount * currentPrice;
    const pnl = currentValue - inv.USDAmount;
    const pnlPct = inv.USDAmount > 0 ? (pnl / inv.USDAmount) * 100 : 0;
    return { ...inv, amount, currentValue, pnl, pnlPct };
  });

  const totalInvested = investments.reduce((s, i) => s + i.USDAmount, 0);
  const totalPnl = enriched.reduce((s, i) => s + i.pnl, 0);

  return (
    <div className="fin-page max-w-6xl space-y-7">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-950">Investments</h1>
          <p className="mt-1 text-[13px] text-slate-500">{investments.length} entries</p>
        </div>
        <InvestmentForm />
      </div>

      {investments.length > 0 && (
        <div className="flex gap-3 text-sm">
          <div className="fin-panel-muted px-4 py-3">
            <p className="fin-label mb-1">Total invested</p>
            <p className="font-semibold text-slate-950">{fmt.usd(totalInvested)}</p>
          </div>
          <div className="fin-panel-muted px-4 py-3">
            <p className="fin-label mb-1">Total P&L</p>
            <p className={`font-semibold ${totalPnl >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {fmt.pnlSign(totalPnl)}
            </p>
          </div>
        </div>
      )}

      <div className="fin-panel overflow-hidden">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/70">
              {["Date", "Asset", "Amount", "Entry price", "Invested", "Current", "P&L", "Actions"].map((h) => (
                <th key={h} className={`px-5 py-3.5 text-[11px] font-semibold uppercase tracking-normal text-slate-500 ${h === "Date" || h === "Asset" || h === "Amount" ? "text-left" : "text-right"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {enriched.map((inv) => (
              <tr key={inv.ID} className="border-b border-slate-100 transition-colors hover:bg-indigo-50/40">
                <td className="px-5 py-3.5 text-xs text-slate-500">{inv.Date.slice(0, 10)}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <AssetIcon asset={inv.Asset} size={24} />
                    <span className={`font-semibold ${inv.Asset === "BTC" ? "text-amber-600" : inv.Asset === "ETH" ? "text-indigo-600" : inv.Asset === "USDC" ? "text-sky-600" : "text-emerald-600"}`}>
                      {inv.Asset}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-xs tabular-nums text-slate-700">
                  {inv.amount > 0 ? inv.amount.toFixed(inv.Asset === "BTC" ? 6 : inv.Asset === "ETH" ? 6 : 2) : "—"}
                </td>
                <td className="px-5 py-3.5 text-right text-xs tabular-nums text-slate-500">
                  {inv.AssetPrice > 0 ? fmt.usd(inv.AssetPrice) : "—"}
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">{fmt.usd(inv.USDAmount)}</td>
                <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                  {fmt.usd(inv.currentValue)}
                </td>
                <td className={`px-5 py-3.5 text-right text-xs font-medium tabular-nums ${inv.pnl >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {`${fmt.pnlSign(inv.pnl)} (${fmt.pct(inv.pnlPct)})`}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <DeleteInvestmentButton id={inv.ID} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {investments.length === 0 && (
          <p className="py-14 text-center text-sm text-slate-400">No investments yet</p>
        )}
      </div>
    </div>
  );
}
