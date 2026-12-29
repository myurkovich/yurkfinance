"use client";

import { useApp } from "@/components/AppProvider";
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getMonthKeyFromDate,
  shiftMonthKey,
  Transaction,
} from "@/lib/types";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";

export default function TransactionsPage() {
  const {
    selectedMonth,
    setSelectedMonth,
    transactions,
    profiles,
    accounts,
    categories,
    openQuickAdd,
  } = useApp();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "expense" | "income">(
    "all"
  );
  const [personFilter, setPersonFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (getMonthKeyFromDate(t.date) !== selectedMonth) return false;
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (personFilter !== "all" && t.added_by !== personFilter) return false;
      if (categoryFilter !== "all" && t.category_name !== categoryFilter)
        return false;
      if (accountFilter !== "all" && (t.account_name || "") !== accountFilter)
        return false;
      if (q) {
        const hay = `${t.category_name} ${t.note || ""} ${t.account_name || ""} ${t.added_by}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    transactions,
    selectedMonth,
    typeFilter,
    personFilter,
    categoryFilter,
    accountFilter,
    search,
  ]);

  const grouped = useMemo(() => {
    const groups: Array<{ date: string; items: Transaction[] }> = [];
    for (const tx of filtered) {
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({ date: tx.date, items: [tx] });
      }
    }
    return groups;
  }, [filtered]);

  const filteredTotal = useMemo(
    () =>
      filtered.reduce(
        (sum, t) => sum + (t.type === "income" ? t.amount : -t.amount),
        0
      ),
    [filtered]
  );

  return (
    <div className="space-y-4">
      {/* Month Switcher */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-stone-200/80 px-2 py-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
          aria-label="Previous month"
          className="w-10 h-10 rounded-xl hover:bg-stone-100 flex items-center justify-center text-navy-700"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-sm font-bold text-navy-700">
          {formatMonthLabel(selectedMonth)}
        </span>
        <button
          type="button"
          onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
          aria-label="Next month"
          className="w-10 h-10 rounded-xl hover:bg-stone-100 flex items-center justify-center text-navy-700"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Add Bar */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openQuickAdd("expense")}
          className="min-h-[46px] rounded-2xl bg-navy-700 hover:bg-navy-800 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd("income")}
          className="min-h-[46px] rounded-2xl bg-forest-600 hover:bg-forest-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          Add Income
        </button>
      </div>

      {/* Filters Card */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, categories, accounts..."
            className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600"
          />
        </div>

        {/* Type Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(["all", "expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                typeFilter === t
                  ? "bg-navy-700 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {t === "all" ? "All" : t === "expense" ? "Expenses" : "Income"}
            </button>
          ))}
          <span className="mx-0.5 text-stone-300">|</span>
          <button
            type="button"
            onClick={() => setPersonFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              personFilter === "all"
                ? "bg-forest-600 text-white"
                : "bg-stone-100 text-stone-600"
            }`}
          >
            Both
          </button>
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPersonFilter(p.display_name)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                personFilter === p.display_name
                  ? "bg-forest-600 text-white"
                  : "bg-stone-100 text-stone-600"
              }`}
            >
              {p.display_name}
            </button>
          ))}
        </div>

        {/* Category & Paid From dropdowns */}
        <div className="grid grid-cols-2 gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[38px] px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-700"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="min-h-[38px] px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-700"
          >
            <option value="all">All Paid From</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs text-stone-500">
          <span>
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
          </span>
          <span className="font-bold text-navy-700">
            Net: {filteredTotal >= 0 ? "+" : "−"}
            {formatCurrency(Math.abs(filteredTotal))}
          </span>
        </div>
      </section>

      {/* Grouped Transactions */}
      {grouped.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center text-sm text-stone-400">
          No matching transactions for {formatMonthLabel(selectedMonth)}.
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map((group) => (
            <section
              key={group.date}
              className="bg-white rounded-3xl border border-stone-200/80 px-4 py-3 shadow-sm"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 pb-2 border-b border-stone-100">
                {formatShortDate(group.date)}
              </p>
              <ul className="divide-y divide-stone-100">
                {group.items.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() => openQuickAdd(tx.type, tx)}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-50/70 rounded-xl px-1 transition"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {tx.note || tx.category_name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-stone-500">
                          <span>{tx.category_name}</span>
                          {tx.account_name && (
                            <span className="px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 font-medium">
                              {tx.account_name}
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded-md bg-navy-50 text-navy-700 font-medium">
                            {tx.added_by}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-bold shrink-0 ${
                          tx.type === "income"
                            ? "text-forest-700"
                            : "text-navy-700"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "−"}
                        {formatCurrency(tx.amount)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
