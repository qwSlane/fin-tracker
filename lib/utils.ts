import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const fmt = {
  usd: (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n),
  pct: (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`,
  pnlSign: (n: number) => `${n >= 0 ? "+" : ""}$${Math.abs(n).toFixed(2)}`,
  crypto: (n: number, decimals = 6) => n.toFixed(decimals),
};

export function healthColor(ratio: number, threshold: number): string {
  const margin = threshold - ratio;
  if (margin < 0.05) return "text-red-600";
  if (margin < 0.12) return "text-amber-600";
  return "text-emerald-600";
}

export function healthBg(ratio: number, threshold: number): string {
  const margin = threshold - ratio;
  if (margin < 0.05) return "bg-red-50 border-red-200 text-red-950";
  if (margin < 0.12) return "bg-amber-50 border-amber-200 text-amber-950";
  return "bg-emerald-50 border-emerald-200 text-emerald-950";
}
