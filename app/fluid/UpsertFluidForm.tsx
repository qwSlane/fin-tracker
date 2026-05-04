"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { api } from "@/lib/api";

export function UpsertFluidForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    id: "",
    asset: "BTC",
    collateral_amount: "",
    debt_usd: "",
    ratio: "",
    liq_threshold: "",
    liq_price: "",
  });

  function set(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.fluid.upsert({
        ID: Number(form.id) || 0,
        Asset: form.asset as "BTC" | "ETH" | "STABLE",
        CollateralAmount: Number(form.collateral_amount),
        DebtUSD: Number(form.debt_usd),
        Ratio: Number(form.ratio),
        LiqThreshold: Number(form.liq_threshold),
        LiqPrice: Number(form.liq_price),
      });
      setOpen(false);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="fin-button">
        <Plus size={14} />
        Add / Update
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="fin-panel w-full max-w-2xl space-y-3 p-4">
      <p className="text-sm font-semibold text-slate-900">Fluid Position</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-xs text-slate-500">ID (0 = new)</span>
          <input type="number" value={form.id} onChange={(e) => set("id", e.target.value)}
            placeholder="0"
            className="fin-input text-xs" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-slate-500">Asset</span>
          <select value={form.asset} onChange={(e) => set("asset", e.target.value)}
            className="fin-input text-xs">
            <option>BTC</option>
            <option>ETH</option>
          </select>
        </label>
        {[
          { k: "collateral_amount", label: "Collateral Amount", placeholder: "0.00764" },
          { k: "debt_usd", label: "Debt USD", placeholder: "344.02" },
          { k: "ratio", label: "Ratio", placeholder: "0.6079" },
          { k: "liq_threshold", label: "Liq Threshold", placeholder: "0.88" },
          { k: "liq_price", label: "Liq Price USD", placeholder: "51143" },
        ].map(({ k, label, placeholder }) => (
          <label key={k} className="space-y-1">
            <span className="text-xs text-slate-500">{label}</span>
            <input type="number" step="any" value={(form as Record<string, string>)[k]}
              onChange={(e) => set(k, e.target.value)} placeholder={placeholder}
              className="fin-input text-xs" />
          </label>
        ))}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading}
          className="fin-button fin-button-primary disabled:opacity-40">
          <Check size={14} />
          {loading ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)}
          className="fin-button border-transparent bg-transparent shadow-none">
          <X size={14} />
          Cancel
        </button>
      </div>
    </form>
  );
}
