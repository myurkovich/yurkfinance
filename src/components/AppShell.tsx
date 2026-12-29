"use client";

import { APP_NAME } from "@/lib/types";
import {
  LayoutDashboard,
  ListOrdered,
  PiggyBank,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { ProfileGate } from "./ProfileGate";
import { TransactionModal } from "./TransactionModal";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Activity", icon: ListOrdered },
  { href: "/goals", label: "Goals", icon: PiggyBank },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { authReady, activeProfile, toast } = useApp();
  const pathname = usePathname();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/yurkfinance-icon.png"
            alt={APP_NAME}
            className="w-16 h-16 object-contain animate-pulse"
          />
          <p className="text-xs font-medium text-stone-400">Loading {APP_NAME}...</p>
        </div>
      </div>
    );
  }

  if (!activeProfile) {
    return <ProfileGate />;
  }

  return (
    <div className="min-h-screen bg-cream text-stone-900 pb-24">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92%] rounded-2xl bg-navy-700 text-white text-xs font-semibold px-4 py-3 shadow-lg text-center">
          {toast}
        </div>
      )}

      {/* Centered Brand Header */}
      <header className="max-w-lg mx-auto px-4 pt-4 pb-2 relative flex flex-col items-center">
        <Link
          href="/settings"
          className="absolute right-4 top-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-stone-200/90 shadow-xs text-xs font-semibold text-navy-700 hover:border-forest-600 transition"
          title="Profile & Settings"
        >
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: activeProfile.avatar_color || "#0F2547" }}
          />
          {activeProfile.display_name}
        </Link>

        <Link
          href="/"
          className="flex flex-col items-center group"
          aria-label={`${APP_NAME} Home`}
        >
          <img
            src="/yurkfinance-icon.png"
            alt={APP_NAME}
            className="w-20 h-20 object-contain transition group-active:scale-95"
          />
          <span className="text-sm font-bold text-navy-700 tracking-tight -mt-1">
            {APP_NAME}
          </span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-4 pt-2 pb-6">{children}</main>

      {/* YurkWorks Footer */}
      <footer className="max-w-lg mx-auto px-4 pb-6 pt-2 flex items-center justify-center gap-1.5 text-xs text-stone-400">
        <span>Built by</span>
        <img
          src="/yurkworks-icon.png"
          alt="YurkWorks"
          className="w-4 h-4 object-contain rounded-sm"
        />
        <span className="font-semibold text-navy-700/80">YurkWorks</span>
      </footer>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-stone-200/80 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition ${
                  active
                    ? "text-forest-700 font-bold"
                    : "text-stone-400 hover:text-stone-600 font-medium"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${active ? "stroke-[2.4]" : "stroke-[1.9]"}`}
                />
                <span className="text-[11px]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Quick-Add / Edit Transaction Modal */}
      <TransactionModal />
    </div>
  );
}
