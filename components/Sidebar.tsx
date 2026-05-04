"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart2,
  ChevronDown,
  ChevronsUpDown,
  Droplets,
  Layers,
  LogOut,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWallet } from "@/lib/wallet";

const nav = [
  { href: "/", label: "Dashboard", icon: BarChart2 },
  { href: "/investments", label: "Investments", icon: TrendingUp },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/pools", label: "Pools", icon: Droplets },
  { href: "/fluid", label: "Fluid", icon: Layers },
];

export function Sidebar() {
  const pathname = usePathname();
  const {
    address,
    accounts,
    connecting,
    walletName,
    providerID,
    availableWallets,
    connect,
    selectWallet,
    selectAccount,
    disconnect,
  } = useWallet();
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

  async function handleConnect() {
    if (availableWallets.length > 1) {
      setWalletPickerOpen((open) => !open);
      return;
    }

    await connect(availableWallets[0]?.id);
    setAccountPickerOpen(true);
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[202px] shrink-0 flex-col border-r border-slate-200 bg-[#fcfcfd]">
      <div className="border-b border-slate-200 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-[12px] font-semibold tracking-tight text-slate-900 shadow-sm">
            fin
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-950">Portfolio Desk</p>
            <p className="text-[11px] text-slate-500">Personal tracking</p>
          </div>
        </div>
      </div>

      <div className="px-1.5 py-3">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Navigation
        </p>
        <nav className="space-y-0.5">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200 ease-out",
                  active
                    ? "bg-slate-200 text-slate-950 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.04)]"
                    : "text-slate-600 hover:bg-white hover:text-slate-950 hover:shadow-[inset_0_0_0_1px_rgba(15,23,42,0.05)]"
                )}
              >
                <span
                  className={cn(
                    "absolute left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-slate-900 transition-all duration-200",
                    active ? "opacity-100" : "opacity-0 group-hover:opacity-40"
                  )}
                />
                <Icon
                  size={15}
                  className={cn(
                    "relative z-10 transition-all duration-200",
                    active ? "translate-x-1 text-slate-950" : "text-slate-500 group-hover:translate-x-0.5 group-hover:text-slate-900"
                  )}
                  strokeWidth={active ? 2.3 : 1.9}
                />
                <span
                  className={cn(
                    "relative z-10 transition-transform duration-200",
                    active ? "translate-x-1" : "group-hover:translate-x-0.5"
                  )}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-slate-200 p-2">
        {address ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => setWalletPickerOpen((open) => !open)}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition-colors hover:bg-slate-50"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                <Wallet size={14} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-slate-900">{walletName}</p>
                <p className="text-[11px] text-slate-500">
                  {address.slice(0, 6)}...{address.slice(-4)}
                </p>
              </div>
              <ChevronsUpDown size={13} className="text-slate-400" />
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                walletPickerOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <div className="space-y-1 px-1 pb-1 pt-2">
                  {availableWallets.length > 0 ? availableWallets.map((wallet) => (
                    <button
                      key={wallet.id}
                      type="button"
                      onClick={async () => {
                        await selectWallet(wallet.id);
                        setWalletPickerOpen(false);
                        setAccountPickerOpen(true);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12px] transition-colors",
                        wallet.id === providerID ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      <span>{wallet.name}</span>
                      {wallet.id === providerID ? (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">Current</span>
                      ) : null}
                    </button>
                  )) : (
                    <p className="px-2 py-2 text-[12px] text-slate-500">No supported wallet extensions found</p>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAccountPickerOpen((open) => !open)}
              className="mt-1 flex w-full items-center justify-between rounded-xl px-2 py-2 text-left transition-colors hover:bg-slate-50"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">Accounts</span>
              <ChevronDown
                size={13}
                className={cn("text-slate-400 transition-transform duration-300", accountPickerOpen && "rotate-180")}
              />
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                accountPickerOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                {accounts.length > 0 ? (
                  <div className="space-y-1 px-1 pb-1">
                    {accounts.map((account) => (
                      <button
                        key={account}
                        type="button"
                        onClick={() => selectAccount(account)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12px] transition-all duration-200",
                          account === address ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <span>{account.slice(0, 6)}...{account.slice(-4)}</span>
                        {account === address ? (
                          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">Active</span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="px-2 pb-2 text-[12px] text-slate-500">No permitted wallet accounts found</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={disconnect}
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-2 py-2 text-[12px] font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              <LogOut size={13} />
              Disconnect
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-2.5 text-[12px] font-medium text-white transition-all duration-200 hover:bg-slate-800 disabled:opacity-50"
            >
              <Wallet size={14} />
              {connecting ? "Connecting..." : "Connect Wallet"}
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                walletPickerOpen ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <div className="space-y-1">
                  {availableWallets.map((wallet) => (
                    <button
                      key={wallet.id}
                      type="button"
                      onClick={async () => {
                        setWalletPickerOpen(false);
                        await connect(wallet.id);
                        setAccountPickerOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12px] text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      <span>{wallet.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
