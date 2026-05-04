const API = resolveApiBase();

function resolveApiBase() {
  const fallback = "http://localhost:8080";
  const configured = process.env.NEXT_PUBLIC_API_URL ?? fallback;

  if (typeof window === "undefined") {
    return configured;
  }

  try {
    const url = new URL(configured);
    const internalHosts = new Set(["api", "localhost", "127.0.0.1", "0.0.0.0"]);

    if (internalHosts.has(url.hostname)) {
      url.hostname = window.location.hostname;
      return url.toString().replace(/\/$/, "");
    }

    return configured;
  } catch {
    return configured;
  }
}

export interface Prices {
  BTC: number;
  ETH: number;
}

export interface FluidPosition {
  ID: number;
  Asset: "BTC" | "ETH" | "STABLE";
  CollateralAmount: number;
  DebtUSD: number;
  Ratio: number;
  LiqThreshold: number;
  LiqPrice: number;
  UpdatedAt: string;
}

export interface PortfolioSummary {
  TotalUSD: number;
  InvestedUSD: number;
  PnLUSD: number;
  PnLPercent: number;
  BTCAmount: number;
  ETHAmount: number;
  USDTAmount: number;
  USDCAmount: number;
  LegacyStableAmount: number;
  BTCValueUSD: number;
  ETHValueUSD: number;
  USDTValueUSD: number;
  USDCValueUSD: number;
  LegacyStableValueUSD: number;
  Prices: Prices;
  FluidPositions: FluidPosition[] | null;
}

export interface Investment {
  ID: number;
  Date: string;
  Asset: "BTC" | "ETH" | "USDT" | "USDC" | "STABLE";
  USDAmount: number;
  AssetAmount: number;
  AssetPrice: number;
  Note: string;
}

export interface Pool {
  ID: number;
  Name: string;
  Network: string;
  Pair: string;
  FeeTier: number;
  RangeLower: number;
  RangeUpper: number;
  Status: "active" | "closed";
  PooledUSD: number;
  PositionURL: string;
  OpenedAt: string;
  ClosedAt: string | null;
}

export interface PoolOperation {
  ID: number;
  PoolID: number;
  Date: string;
  Action: "invest" | "fee_collect" | "withdraw" | "swap" | "move_range" | "reinvest";
  Asset1Amount: number;
  Asset2Amount: number;
  FeeUSD: number;
  TxHash: string;
  TotalUSD: number;
  Note: string;
}

export interface SwapTransaction {
  tx_hash: string;
  date: string;
  timestamp: number;
  from_token: string;
  to_token: string;
  from_amount: number;
  to_amount: number;
}

export interface UniswapPosition {
  id: string;
  pool: string;
  token0: string;
  token1: string;
  fee_tier: number;
  tick_lower: number;
  tick_upper: number;
  price_lower: number;
  price_upper: number;
  liquidity: string;
  deposited_token0: number;
  deposited_token1: number;
  collected_fees_token0: number;
  collected_fees_token1: number;
  current_tick: number;
}

export interface FluidVaultPosition {
  vault_id: number;
  vault_name: string;
  collateral_token: string;
  debt_token: string;
  collateral_amount: number;
  debt_amount: number;
  ratio: number;
  liquidation_price: number;
  liquidation_ratio: number;
}

export interface InvestmentCreateInput {
  Date: string;
  Asset: Investment["Asset"];
  USDAmount: number;
  AssetAmount: number;
  AssetPrice: number;
  Note: string;
}

export interface PoolCreateInput {
  Name: string;
  Network: string;
  Pair: string;
  FeeTier: number;
  RangeLower: number;
  RangeUpper: number;
  PooledUSD: number;
  PositionURL: string;
  OpenedAt: string;
}

export interface FluidUpsertInput {
  ID: number;
  Asset: FluidPosition["Asset"];
  CollateralAmount: number;
  DebtUSD: number;
  Ratio: number;
  LiqThreshold: number;
  LiqPrice: number;
}

async function get<T>(path: string, fresh = false): Promise<T> {
  const res = await fetch(`${API}${path}`, fresh ? { cache: "no-store" } : { next: { revalidate: 30 } });
  if (!res.ok) {
    const payload = await res.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error ? `${payload.error}` : `API error ${res.status}: ${path}`);
  }
  return res.json();
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export const api = {
  portfolio: () => get<PortfolioSummary>("/api/portfolio", true),
  prices: () => get<Prices>("/api/prices"),
  investments: {
    list: () => get<Investment[]>("/api/investments"),
    create: (body: InvestmentCreateInput) =>
      post<Investment>("/api/investments", {
        date: body.Date,
        asset: body.Asset,
        usd_amount: body.USDAmount,
        asset_amount: body.AssetAmount,
        asset_price: body.AssetPrice,
        note: body.Note,
      }),
    delete: async (id: number) => {
      const res = await fetch(`${API}/api/investments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
    },
  },
  pools: {
    list: () => get<Pool[]>("/api/pools"),
    create: (body: PoolCreateInput) =>
      post<Pool>("/api/pools", {
        name: body.Name,
        network: body.Network,
        pair: body.Pair,
        fee_tier: body.FeeTier,
        range_lower: body.RangeLower,
        range_upper: body.RangeUpper,
        pooled_usd: body.PooledUSD,
        position_url: body.PositionURL,
        opened_at: body.OpenedAt,
      }),
    operations: (id: number) => get<PoolOperation[]>(`/api/pools/${id}/operations`),
    addOperation: (id: number, body: Omit<PoolOperation, "ID" | "PoolID">) =>
      post<PoolOperation>(`/api/pools/${id}/operations`, body),
  },
  fluid: {
    list: () => get<FluidPosition[]>("/api/fluid"),
    upsert: (body: FluidUpsertInput) =>
      post<FluidPosition>("/api/fluid", {
        id: body.ID,
        asset: body.Asset,
        collateral_amount: body.CollateralAmount,
        debt_usd: body.DebtUSD,
        ratio: body.Ratio,
        liq_threshold: body.LiqThreshold,
        liq_price: body.LiqPrice,
      }),
    delete: (id: number) =>
      fetch(`${API}/api/fluid/${id}`, { method: "DELETE" }),
  },
  chain: {
    swaps: (address: string, refresh = false) =>
      get<SwapTransaction[]>(
        `/api/chain/swaps?address=${encodeURIComponent(address)}${refresh ? "&refresh=1" : ""}`
      ),
    uniswap: (address: string) => get<UniswapPosition[]>(`/api/chain/uniswap?address=${encodeURIComponent(address)}`),
    fluid: (address: string) => get<FluidVaultPosition[]>(`/api/chain/fluid?address=${encodeURIComponent(address)}`),
  },
};
