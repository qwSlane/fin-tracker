"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { api } from "@/lib/api";

export function CreatePoolForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    network: "Arbitrum",
    pair: "ETH/USDT",
    fee_tier: "0.05",
    range_lower: "",
    range_upper: "",
    pooled_usd: "",
    position_url: "",
    opened_at: new Date().toISOString().slice(0, 10),
  });

  function set(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.pools.create({
        Name: form.name,
        Network: form.network,
        Pair: form.pair,
        FeeTier: Number(form.fee_tier),
        RangeLower: Number(form.range_lower),
        RangeUpper: Number(form.range_upper),
        PooledUSD: Number(form.pooled_usd),
        PositionURL: form.position_url,
        OpenedAt: form.opened_at,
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
        Add Pool
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="fin-panel w-full max-w-2xl space-y-3 p-4">
      <p className="text-sm font-semibold text-slate-900">New Pool</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { k: "name", label: "Name", placeholder: "U-WETH/USDT" },
          { k: "network", label: "Network", placeholder: "Arbitrum" },
          { k: "pair", label: "Pair", placeholder: "ETH/USDT" },
          { k: "fee_tier", label: "Fee Tier %", placeholder: "0.05" },
          { k: "range_lower", label: "Range Lower", placeholder: "2500" },
          { k: "range_upper", label: "Range Upper", placeholder: "3500" },
          { k: "pooled_usd", label: "Pooled USD", placeholder: "500" },
          { k: "opened_at", label: "Opened At", placeholder: "" },
          { k: "position_url", label: "Position URL", placeholder: "https://..." },
        ].map(({ k, label, placeholder }) => (
          <label key={k} className="space-y-1">
            <span className="text-xs text-slate-500">{label}</span>
            <input
              type={k === "opened_at" ? "date" : "text"}
              value={(form as Record<string, string>)[k]}
              onChange={(e) => set(k, e.target.value)}
              placeholder={placeholder}
              className="fin-input text-xs"
            />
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
