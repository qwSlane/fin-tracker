"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Coins, DollarSign, PencilLine, Plus, Sparkles, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn, fmt } from "@/lib/utils";

const ASSETS = [
  { value: "BTC", label: "Bitcoin", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  { value: "ETH", label: "Ethereum", tone: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  { value: "USDT", label: "Tether", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { value: "USDC", label: "USD Coin", tone: "bg-sky-50 text-sky-700 ring-sky-200" },
] as const;

type AssetValue = typeof ASSETS[number]["value"];

export function InvestmentForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    asset: "BTC" as AssetValue,
    usd_amount: "",
    asset_amount: "",
    asset_price: "",
    note: "",
  });

  const isStable = form.asset === "USDT" || form.asset === "USDC";
  const usdAmount = Number(form.usd_amount) || 0;
  const assetAmountInput = Number(form.asset_amount) || 0;
  const assetPriceInput = Number(form.asset_price) || 0;
  const resolvedAssetAmount = isStable
    ? assetAmountInput || usdAmount
    : assetAmountInput || (usdAmount > 0 && assetPriceInput > 0 ? usdAmount / assetPriceInput : 0);
  const resolvedAssetPrice = isStable
    ? 1
    : assetPriceInput || (usdAmount > 0 && assetAmountInput > 0 ? usdAmount / assetAmountInput : 0);
  const activeAsset = ASSETS.find((asset) => asset.value === form.asset) ?? ASSETS[0];

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setQuickDate(offsetDays: number) {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    setField("date", date.toISOString().slice(0, 10));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await api.investments.create({
        Date: form.date,
        Asset: form.asset,
        USDAmount: usdAmount,
        AssetAmount: resolvedAssetAmount,
        AssetPrice: resolvedAssetPrice,
        Note: form.note.trim(),
      });

      setOpen(false);
      setForm({
        date: new Date().toISOString().slice(0, 10),
        asset: "BTC",
        usd_amount: "",
        asset_amount: "",
        asset_price: "",
        note: "",
      });
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="fin-button">
        <Plus size={14} />
        Add Investment
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="fin-panel w-full max-w-4xl space-y-5 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[15px] font-semibold text-slate-950">Add investment</p>
          <p className="mt-1 text-[13px] text-slate-500">
            Pick the asset, enter what you spent, and the form will fill the rest where it can.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.9fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-slate-600">
              <Coins size={14} />
              Asset
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {ASSETS.map((asset) => (
                <button
                  key={asset.value}
                  type="button"
                  onClick={() => setField("asset", asset.value)}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left transition-all",
                    form.asset === asset.value
                      ? `ring-1 ${asset.tone} border-current shadow-sm`
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <p className="text-[13px] font-semibold">{asset.value}</p>
                  <p className="mt-1 text-[12px] opacity-80">{asset.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <CalendarDays size={13} />
                Date
              </span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setField("date", e.target.value)}
                className="fin-input text-sm"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setQuickDate(0)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  Today
                </button>
                <button type="button" onClick={() => setQuickDate(-1)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  Yesterday
                </button>
              </div>
            </label>

            <label className="space-y-1.5">
              <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <DollarSign size={13} />
                Amount invested
              </span>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                value={form.usd_amount}
                onChange={(e) => setField("usd_amount", e.target.value)}
                placeholder="1500"
                className="fin-input text-sm"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                {isStable ? `${form.asset} amount` : `${form.asset} amount bought`}
              </span>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                value={form.asset_amount}
                onChange={(e) => setField("asset_amount", e.target.value)}
                placeholder={isStable ? "1500" : "0.0215"}
                className="fin-input text-sm"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                {isStable ? "Entry price" : `Price per ${form.asset}`}
              </span>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                value={isStable ? "1" : form.asset_price}
                onChange={(e) => setField("asset_price", e.target.value)}
                placeholder={isStable ? "1" : "68000"}
                disabled={isStable}
                className="fin-input text-sm disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
              />
            </label>
          </div>

          <label className="space-y-1.5">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <PencilLine size={13} />
              Note
            </span>
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setField("note", e.target.value)}
              placeholder="Exchange, wallet, reason, strategy, anything useful for later."
              className="fin-input min-h-24 resize-y py-3 text-sm"
            />
          </label>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-slate-600">
              <Sparkles size={14} />
              Preview
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-slate-500">Asset</span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${activeAsset.tone}`}>
                  {activeAsset.value}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-slate-500">Invested</span>
                <span className="text-sm font-semibold text-slate-950">{usdAmount > 0 ? fmt.usd(usdAmount) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-slate-500">Resolved amount</span>
                <span className="text-sm font-semibold text-slate-950">
                  {resolvedAssetAmount > 0 ? `${resolvedAssetAmount.toFixed(isStable ? 2 : 6)} ${form.asset}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-slate-500">Resolved price</span>
                <span className="text-sm font-semibold text-slate-950">
                  {resolvedAssetPrice > 0 ? fmt.usd(resolvedAssetPrice) : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-[12px] text-slate-500">
            {isStable ? (
              <p>
                Stable entries default to <span className="font-semibold text-slate-700">$1.00</span>. If you only enter the USD spent, the token amount will mirror it.
              </p>
            ) : (
              <p>
                You can enter either <span className="font-semibold text-slate-700">amount + price</span> or <span className="font-semibold text-slate-700">amount invested + one of them</span>. The form resolves the missing value automatically.
              </p>
            )}
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="fin-button fin-button-primary disabled:opacity-40">
              <Check size={14} />
              {loading ? "Saving..." : "Save investment"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="fin-button border-transparent bg-transparent shadow-none"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
