export function PoolProtocolBadge({ protocol }: { protocol: "uniswap" }) {
  if (protocol !== "uniswap") return null;

  return (
    <span title="Uniswap" aria-label="Uniswap" className="inline-flex shrink-0 items-center justify-center">
      <img
        src="/uniswap-logo.svg"
        alt="Uniswap"
        className="h-11 w-11 object-contain"
      />
    </span>
  );
}

export function isUniswapPool(input: { Name?: string | null; PositionURL?: string | null }) {
  return (
    input.Name?.startsWith("UNI ") ||
    input.PositionURL?.includes("app.uniswap.org/positions/v3/arbitrum/") ||
    false
  );
}
