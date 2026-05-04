"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import { Activity, Check, ExternalLink, Loader2, MoveRight, RotateCw } from "lucide-react";
import { api, type SwapTransaction } from "@/lib/api";
import { AssetIcon } from "@/components/AssetIcon";
import { useWallet } from "@/lib/wallet";
import { fmt } from "@/lib/utils";
import styles from "./transactions.module.css";

const headingFont = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"] });
const monoFont = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"] });

const STABLE_TOKENS = new Set(["USDT", "USDC", "STABLE"]);

function extractImportedTxHashes(notes: string[]) {
  const hashes = new Set<string>();
  for (const note of notes) {
    const matches = note.match(/0x[a-fA-F0-9]{8,64}/g);
    if (!matches) continue;
    for (const match of matches) hashes.add(match.toLowerCase());
  }
  return hashes;
}

function tokenToUSD(token: string, amount: number, prices: { BTC: number; ETH: number }) {
  if (token === "BTC") return amount * prices.BTC;
  if (token === "ETH") return amount * prices.ETH;
  if (STABLE_TOKENS.has(token)) return amount;
  return 0;
}

function swapKindLabel(swap: Pick<SwapTransaction, "from_token" | "to_token">) {
  const fromStable = STABLE_TOKENS.has(swap.from_token);
  const toStable = STABLE_TOKENS.has(swap.to_token);

  if (fromStable && !toStable) return `Buy ${swap.to_token}`;
  if (!fromStable && toStable) return `Sell ${swap.from_token}`;
  return `${swap.from_token} -> ${swap.to_token}`;
}

function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp * 1000));
}

function formatDateOnly(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(new Date(date));
}

function impliedPrice(swap: SwapTransaction) {
  const fromStable = STABLE_TOKENS.has(swap.from_token);
  const toStable = STABLE_TOKENS.has(swap.to_token);

  if (fromStable && !toStable && swap.to_amount > 0) return fmt.usd(swap.from_amount / swap.to_amount);
  if (!fromStable && toStable && swap.from_amount > 0) return fmt.usd(swap.to_amount / swap.from_amount);
  return "—";
}

export default function TransactionsPage() {
  const { address } = useWallet();
  const [swaps, setSwaps] = useState<SwapTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imported, setImported] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState<string | null>(null);
  const [prices, setPrices] = useState({ BTC: 0, ETH: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTx, setSelectedTx] = useState<string | null>(null);
  const router = useRouter();

  async function loadTransactions(refresh = false) {
    if (!address) return;

    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");
    await Promise.all([api.chain.swaps(address, refresh), api.prices(), api.investments.list()])
      .then(([s, p, investments]) => {
        const nextSwaps = s ?? [];
        setSwaps(nextSwaps);
        setPrices(p);
        setImported(extractImportedTxHashes((investments ?? []).map((investment) => investment.Note ?? "")));
        setSelectedTx((current) => {
          if (current && nextSwaps.some((swap) => swap.tx_hash === current)) return current;
          return nextSwaps[0]?.tx_hash ?? null;
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    void loadTransactions(false);
  }, [address]);

  async function importAsInvestment(swap: SwapTransaction) {
    const asset = swap.to_token as "BTC" | "ETH" | "USDT" | "USDC" | "STABLE";
    if (!["BTC", "ETH", "USDT", "USDC", "STABLE"].includes(asset)) return;

    setImporting(swap.tx_hash);
    try {
      const fromStable = STABLE_TOKENS.has(swap.from_token);
      const price = asset === "BTC" ? prices.BTC : asset === "ETH" ? prices.ETH : 1;
      const usdAmount = fromStable ? swap.from_amount : swap.to_amount * price;
      const assetPrice = STABLE_TOKENS.has(asset) ? 1 : usdAmount / swap.to_amount;

      await api.investments.create({
        Date: swap.date,
        Asset: asset,
        USDAmount: usdAmount,
        AssetAmount: swap.to_amount,
        AssetPrice: assetPrice,
        Note: `swap ${swap.from_token} -> ${swap.to_token} | ${swap.tx_hash}`,
      });
      setImported((prev) => new Set(prev).add(swap.tx_hash.toLowerCase()));
      router.refresh();
    } finally {
      setImporting(null);
    }
  }

  const enriched = useMemo(() => {
    return swaps.map((swap) => {
      const canImport = ["BTC", "ETH", "USDT", "USDC", "STABLE"].includes(swap.to_token);
      const done =
        imported.has(swap.tx_hash.toLowerCase()) ||
        imported.has(swap.tx_hash.slice(0, 10).toLowerCase());
      const sentUSD = tokenToUSD(swap.from_token, swap.from_amount, prices);
      const receivedUSD = tokenToUSD(swap.to_token, swap.to_amount, prices);
      return {
        ...swap,
        canImport,
        done,
        sentUSD,
        receivedUSD,
        route: `${swap.from_token} -> ${swap.to_token}`,
        kindLabel: swapKindLabel(swap),
      };
    });
  }, [swaps, imported, prices]);

  const selectedSwap = enriched.find((swap) => swap.tx_hash === selectedTx) ?? enriched[0] ?? null;
  const routePeers = selectedSwap
    ? enriched.filter((swap) => swap.route === selectedSwap.route && swap.tx_hash !== selectedSwap.tx_hash).slice(0, 6)
    : [];

  if (!address) {
    return (
      <div className={`fin-page max-w-7xl ${styles.page}`}>
        <div className={styles.shell}>
          <div className={styles.header}>
            <div className={styles.eyebrow}>
              <Activity size={12} />
              Transactions
            </div>
            <h1 className={`${headingFont.className} mt-4 text-[32px] font-bold tracking-[-0.05em] text-white`}>Execution blotter</h1>
            <p className="mt-3 text-sm text-slate-400">Connect wallet to load the transactions console.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fin-page max-w-7xl space-y-6 ${styles.page}`}>
      <div className={styles.shell}>
        <div className={styles.header}>
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className={styles.eyebrow}>
                <Activity size={12} />
                Transactions Console
              </div>
              <h1 className={`${headingFont.className} mt-4 text-[32px] font-bold tracking-[-0.05em] text-white md:text-[42px]`}>
                Execution blotter
              </h1>
              <p className="mt-3 max-w-3xl text-[14px] leading-6 text-slate-400">
                Denser tape on the left, focused fill inspector on the right. Less decoration, more terminal.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 xl:items-end">
              <button
                type="button"
                onClick={() => void loadTransactions(true)}
                disabled={loading || refreshing}
                className={`${styles.darkButton} ${monoFont.className} text-[12px] font-semibold disabled:opacity-50`}
              >
                <RotateCw size={13} className={refreshing ? "animate-spin" : ""} />
                refresh_tape
              </button>
              <div className={`${styles.chipRow} ${monoFont.className}`}>
                <div className={styles.chip}>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-slate-500">wallet</span>
                  <span className="text-[12px] font-medium text-slate-100">{address.slice(0, 6)}...{address.slice(-4)}</span>
                </div>
                {selectedSwap ? (
                  <div className={styles.chip}>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-slate-500">route</span>
                    <span className="text-[12px] font-medium text-slate-100">{selectedSwap.route}</span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.content}>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-400">
              <Loader2 size={16} className="animate-spin" /> Loading transactions...
            </div>
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          {!loading && !error && enriched.length > 0 && (
            <div className={styles.grid}>
              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div className={`${styles.blotterHeader} ${monoFont.className}`}>
                    <span>Booked</span>
                    <span>Route</span>
                    <span className="text-right">Receive</span>
                    <span className="text-right">Value</span>
                    <span>State</span>
                  </div>
                </div>

                <div className={monoFont.className}>
                  {enriched.map((swap) => {
                    const active = selectedSwap?.tx_hash === swap.tx_hash;
                    return (
                      <button
                        key={swap.tx_hash}
                        type="button"
                        onClick={() => setSelectedTx(swap.tx_hash)}
                        className={`${styles.row} ${active ? styles.rowActive : ""}`}
                      >
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-slate-100">{swap.date}</p>
                          <p className={`mt-1 text-[10px] ${styles.rowMuted}`}>{formatTimestamp(swap.timestamp)}</p>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-3">
                            <div className="relative h-9 w-10 shrink-0">
                              <AssetIcon asset={swap.from_token} size={24} className="absolute left-0 top-0 border-2 border-[#121826]" />
                              <AssetIcon asset={swap.to_token} size={24} className="absolute bottom-0 right-0 border-2 border-[#121826]" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-[13px] font-semibold text-slate-100">{swap.route}</span>
                                <span className={styles.tag}>{swap.kindLabel}</span>
                              </div>
                              <p className={`mt-1 truncate text-[11px] ${styles.rowMuted}`}>
                                {fmt.crypto(swap.from_amount, 6)} {swap.from_token} <MoveRight size={11} className="mx-1 inline-block" /> {fmt.crypto(swap.to_amount, 6)} {swap.to_token}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-[12px] font-semibold text-slate-100">+{fmt.crypto(swap.to_amount, 6)}</p>
                          <p className={`mt-1 text-[10px] ${styles.rowMuted}`}>{swap.to_token}</p>
                        </div>

                        <div className="text-right">
                          <p className="text-[12px] font-semibold text-slate-100">
                            {swap.receivedUSD > 0 ? fmt.usd(swap.receivedUSD) : "—"}
                          </p>
                          <p className={`mt-1 text-[10px] ${styles.rowMuted}`}>
                            {swap.sentUSD > 0 ? fmt.usd(swap.sentUSD) : "—"} out
                          </p>
                        </div>

                        <div className="min-w-0">
                          {swap.done ? (
                            <span className={`${styles.tag} ${styles.tagGreen}`}>
                              <Check size={10} />
                              Added
                            </span>
                          ) : swap.canImport ? (
                            <span className={`${styles.tag} ${styles.tagAccent}`}>Ready</span>
                          ) : (
                            <span className={styles.tag}>View</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <aside className="space-y-4">
                {selectedSwap ? (
                  <>
                    <section className={styles.sidePanel}>
                      <div className={styles.inspector}>
                        <div className="mb-5 flex items-start justify-between gap-4">
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">selected_fill</p>
                            <div className="mt-3 flex items-center gap-3">
                              <div className="relative h-11 w-12 shrink-0">
                                <AssetIcon asset={selectedSwap.from_token} size={28} className="absolute left-0 top-0 border-2 border-[#171f31]" />
                                <AssetIcon asset={selectedSwap.to_token} size={28} className="absolute bottom-0 right-0 border-2 border-[#171f31]" />
                              </div>
                              <div>
                                <h2 className={`${headingFont.className} text-[22px] font-bold tracking-[-0.04em] text-white`}>{selectedSwap.route}</h2>
                                <p className={`${monoFont.className} mt-1 text-[11px] text-slate-400`}>{selectedSwap.kindLabel}</p>
                              </div>
                            </div>
                          </div>
                          <a
                            href={`https://arbiscan.io/tx/${selectedSwap.tx_hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl border border-white/10 bg-white/5 p-2 text-white/66 transition-colors hover:bg-white/10 hover:text-white"
                          >
                            <ExternalLink size={14} />
                          </a>
                        </div>

                        <div className={styles.metricGrid}>
                          <div className={styles.metricCard}>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">sent</p>
                            <p className={`${monoFont.className} mt-2 text-[16px] font-semibold text-white`}>
                              {fmt.crypto(selectedSwap.from_amount, 6)} {selectedSwap.from_token}
                            </p>
                            <p className={`${monoFont.className} mt-2 text-[11px] text-slate-400`}>
                              {selectedSwap.sentUSD > 0 ? fmt.usd(selectedSwap.sentUSD) : "Value unavailable"}
                            </p>
                          </div>
                          <div className={styles.metricCard}>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">received</p>
                            <p className={`${monoFont.className} mt-2 text-[16px] font-semibold text-white`}>
                              {fmt.crypto(selectedSwap.to_amount, 6)} {selectedSwap.to_token}
                            </p>
                            <p className={`${monoFont.className} mt-2 text-[11px] text-slate-400`}>
                              {selectedSwap.receivedUSD > 0 ? fmt.usd(selectedSwap.receivedUSD) : "Value unavailable"}
                            </p>
                          </div>
                        </div>

                        <div className={`${styles.terminal} ${monoFont.className}`}>
                          <div className={styles.terminalGrid}>
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">booked</p>
                              <p className="mt-2 text-[12px] text-white">{formatDateOnly(selectedSwap.date)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">observed</p>
                              <p className="mt-2 text-[12px] text-white">{formatTimestamp(selectedSwap.timestamp)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">implied_price</p>
                              <p className="mt-2 text-[12px] text-white">{impliedPrice(selectedSwap)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">tx_ref</p>
                              <p className="mt-2 text-[12px] text-white">{selectedSwap.tx_hash.slice(0, 10)}...{selectedSwap.tx_hash.slice(-6)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 rounded-[12px] border border-white/10 bg-white/5 p-4">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">import_state</p>
                          <p className="mt-2 text-[14px] font-semibold text-white">
                            {selectedSwap.done ? "Already added to investments" : selectedSwap.canImport ? "Ready to import as investment" : "Not importable to investments"}
                          </p>
                          {selectedSwap.canImport && !selectedSwap.done ? (
                            <button
                              onClick={() => void importAsInvestment(selectedSwap)}
                              disabled={importing === selectedSwap.tx_hash}
                              className={`mt-4 inline-flex min-w-[128px] items-center justify-center gap-2 border border-white/18 bg-white px-3 py-2 text-[12px] font-semibold text-slate-950 transition-colors hover:bg-slate-100 disabled:opacity-50 ${monoFont.className}`}
                            >
                              {importing === selectedSwap.tx_hash ? <Loader2 size={13} className="animate-spin" /> : "import_fill"}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </section>

                    <section className={styles.panel}>
                      <div className={styles.panelHeader}>
                        <p className={`${monoFont.className} text-[10px] uppercase tracking-[0.14em] text-slate-500`}>same_route_nearby</p>
                      </div>
                      <div className="p-4">
                        {routePeers.length > 0 ? (
                          <div className={styles.peerList}>
                            {routePeers.map((swap) => (
                              <button
                                key={swap.tx_hash}
                                type="button"
                                onClick={() => setSelectedTx(swap.tx_hash)}
                                className={styles.peer}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <div>
                                    <p className={`${monoFont.className} text-[12px] font-semibold text-slate-100`}>{swap.date}</p>
                                    <p className="mt-1 text-[11px] text-slate-500">{swap.kindLabel}</p>
                                  </div>
                                  <div className="text-right">
                                    <p className={`${monoFont.className} text-[12px] font-semibold text-slate-100`}>
                                      {swap.receivedUSD > 0 ? fmt.usd(swap.receivedUSD) : "—"}
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate-500">{fmt.crypto(swap.to_amount, 6)} {swap.to_token}</p>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">No other swaps with this exact route in the current list.</p>
                        )}
                      </div>
                    </section>
                  </>
                ) : null}
              </aside>
            </div>
          )}

          {!loading && !error && enriched.length === 0 && (
            <div className={styles.empty}>No swaps found</div>
          )}
        </div>
      </div>
    </div>
  );
}
