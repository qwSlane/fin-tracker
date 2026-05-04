"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on: (event: string, cb: (accounts: string[]) => void) => void;
  removeListener: (event: string, cb: (accounts: string[]) => void) => void;
  providers?: EthereumProvider[];
  isMetaMask?: boolean;
  isWalletZero?: boolean;
  isCoinbaseWallet?: boolean;
  isRabby?: boolean;
  isBraveWallet?: boolean;
}

interface WalletWindow extends Window {
  ethereum?: EthereumProvider;
}

const ADDRESS_STORAGE_KEY = "fin_wallet";
const WALLET_PROVIDER_STORAGE_KEY = "fin_wallet_provider";

type WalletProviderID = "metamask" | "wallet-zero";

interface AvailableWallet {
  id: WalletProviderID;
  name: string;
}

function getWindowEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  return (window as WalletWindow).ethereum ?? null;
}

function getInjectedProviders(): EthereumProvider[] {
  const ethereum = getWindowEthereum();
  if (!ethereum) return [];
  return ethereum.providers?.length ? ethereum.providers : [ethereum];
}

function getProviderID(provider: EthereumProvider | null): WalletProviderID | null {
  if (!provider) return null;
  if (provider.isWalletZero) return "wallet-zero";
  if (provider.isMetaMask) return "metamask";
  return null;
}

function getAvailableWallets(): AvailableWallet[] {
  const seen = new Set<WalletProviderID>();
  const wallets: AvailableWallet[] = [];

  for (const provider of getInjectedProviders()) {
    const id = getProviderID(provider);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    wallets.push({
      id,
      name: id === "wallet-zero" ? "Wallet Zero" : "MetaMask",
    });
  }

  return wallets;
}

function getStoredProviderID(): WalletProviderID | null {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem(WALLET_PROVIDER_STORAGE_KEY);
  return value === "metamask" || value === "wallet-zero" ? value : null;
}

function persistProviderID(id: WalletProviderID | null) {
  if (typeof window === "undefined") return;
  if (id) {
    localStorage.setItem(WALLET_PROVIDER_STORAGE_KEY, id);
  } else {
    localStorage.removeItem(WALLET_PROVIDER_STORAGE_KEY);
  }
}

function getProviderByID(id: WalletProviderID | null) {
  if (!id) return null;
  return getInjectedProviders().find((provider) => getProviderID(provider) === id) ?? null;
}

function resolveProviderID(preferred?: WalletProviderID | null) {
  const available = getAvailableWallets();
  if (preferred && available.some((wallet) => wallet.id === preferred)) return preferred;
  if (available.some((wallet) => wallet.id === "metamask")) return "metamask";
  return available[0]?.id ?? null;
}

function getPreferredProvider(preferred?: WalletProviderID | null) {
  const providerID = resolveProviderID(preferred ?? getStoredProviderID());
  return getProviderByID(providerID);
}

function getProviderName(provider: EthereumProvider | null) {
  if (!provider) return "MetaMask";
  if (provider.isWalletZero) return "Wallet Zero";
  if (provider.isMetaMask) return "MetaMask";
  return "Wallet";
}

function normalizeAccounts(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((account): account is string => typeof account === "string");
}

function getStoredAddress() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADDRESS_STORAGE_KEY);
}

function persistAddress(address: string | null) {
  if (typeof window === "undefined") return;

  if (address) {
    localStorage.setItem(ADDRESS_STORAGE_KEY, address);
  } else {
    localStorage.removeItem(ADDRESS_STORAGE_KEY);
  }
}

function pickAddress(accounts: string[], preferredAddress?: string | null) {
  if (preferredAddress && accounts.includes(preferredAddress)) return preferredAddress;
  return accounts[0] ?? null;
}

interface WalletState {
  address: string | null;
  accounts: string[];
  connecting: boolean;
  walletName: string;
  providerID: WalletProviderID | null;
  availableWallets: AvailableWallet[];
  connect: (providerID?: WalletProviderID) => Promise<void>;
  selectWallet: (providerID: WalletProviderID) => Promise<void>;
  selectAccount: (account: string) => void;
  disconnect: () => void;
}

const WalletContext = createContext<WalletState>({
  address: null,
  accounts: [],
  connecting: false,
  walletName: "MetaMask",
  providerID: null,
  availableWallets: [],
  connect: async () => {},
  selectWallet: async () => {},
  selectAccount: () => {},
  disconnect: () => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [providerID, setProviderID] = useState<WalletProviderID | null>(null);

  const syncAccounts = useCallback((nextAccounts: string[], preferredAddress?: string | null) => {
    setAccounts(nextAccounts);
    setAddress((currentAddress) => {
      const nextAddress = pickAddress(nextAccounts, preferredAddress ?? currentAddress ?? getStoredAddress());
      persistAddress(nextAddress);
      return nextAddress;
    });
  }, []);

  useEffect(() => {
    const resolvedProviderID = resolveProviderID(providerID ?? getStoredProviderID());
    setProviderID(resolvedProviderID);
    persistProviderID(resolvedProviderID);

    const provider = getPreferredProvider(resolvedProviderID);
    if (!provider) return;

    function onAccountsChanged(nextAccounts: string[]) {
      syncAccounts(nextAccounts);
    }

    provider.on("accountsChanged", onAccountsChanged);
    void provider
      .request({ method: "eth_accounts" })
      .then(normalizeAccounts)
      .then((nextAccounts) => syncAccounts(nextAccounts, getStoredAddress()))
      .catch(() => {});

    return () => provider.removeListener("accountsChanged", onAccountsChanged);
  }, [providerID, syncAccounts]);

  const connect = useCallback(async (nextProviderID?: WalletProviderID) => {
    const resolvedProviderID = resolveProviderID(nextProviderID ?? providerID ?? getStoredProviderID());
    const provider = getPreferredProvider(resolvedProviderID);
    if (!provider) {
      alert("No supported wallet extension found");
      return;
    }

    setProviderID(resolvedProviderID);
    persistProviderID(resolvedProviderID);
    setConnecting(true);
    try {
      try {
        await provider.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch {}

      const nextAccounts = normalizeAccounts(await provider.request({ method: "eth_requestAccounts" }));
      syncAccounts(nextAccounts, getStoredAddress());
    } catch (error) {
      console.error("Wallet connection failed", error);
    } finally {
      setConnecting(false);
    }
  }, [providerID, syncAccounts]);

  const selectWallet = useCallback(async (nextProviderID: WalletProviderID) => {
    setProviderID(nextProviderID);
    persistProviderID(nextProviderID);
    setAccounts([]);
    setAddress(null);
    persistAddress(null);
    await connect(nextProviderID);
  }, [connect]);

  const selectAccount = useCallback((account: string) => {
    setAddress((currentAddress) => {
      if (!accounts.includes(account)) return currentAddress;
      persistAddress(account);
      return account;
    });
  }, [accounts]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setAccounts([]);
    persistAddress(null);
    setProviderID(null);
    persistProviderID(null);
  }, []);

  const walletName = getProviderName(getPreferredProvider(providerID));
  const availableWallets = getAvailableWallets();

  return (
    <WalletContext.Provider
      value={{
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
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
