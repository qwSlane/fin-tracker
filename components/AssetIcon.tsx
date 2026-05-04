import { cn } from "@/lib/utils";

const assetSources: Record<string, string> = {
  BTC: "/asset-icons/btc.svg",
  ETH: "/asset-icons/eth.svg",
  USDT: "/asset-icons/usdt.svg",
  USDC: "/asset-icons/usdc.svg",
};

export function AssetIcon({
  asset,
  size = 28,
  className,
}: {
  asset: string;
  size?: number;
  className?: string;
}) {
  const normalized = asset.toUpperCase();
  const src = assetSources[normalized];

  if (!src) {
    return (
      <span
        title={asset}
        aria-label={asset}
        className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold uppercase text-slate-700", className)}
        style={{ width: size, height: size }}
      >
        {asset.slice(0, 1) || "?"}
      </span>
    );
  }

  return (
    <span
      title={asset}
      aria-label={asset}
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <img src={src} alt={asset} className="h-full w-full object-contain" />
    </span>
  );
}
