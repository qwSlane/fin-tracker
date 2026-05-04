import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { ConsolePanel } from "@/components/ConsolePanel";
import { WalletProvider } from "@/lib/wallet";

export const metadata: Metadata = {
  title: "Fin Tracker",
  description: "Personal crypto portfolio tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#f7f8fb] text-slate-950 antialiased">
        <WalletProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 overflow-y-auto">{children}</main>
            <ConsolePanel />
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
