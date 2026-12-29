"use client";

import { useApp } from "@/components/AppProvider";
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getMonthKeyFromDate,
  shiftMonthKey,
} from "@/lib/types";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Plus,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

export default function OverviewPage() {
  const {
    selectedMonth,
    setSelectedMonth,
    categories,
    transactions,
    goals,
    loadingData,
    dataError,
    openQuickAdd,
  } = useApp();

  const monthTxs = useMemo(
    () =>
      transactions.filter(
        (t) => getMonthKeyFromDate(t.date) === selectedMonth
      ),
    [transactions, selectedMonth]
  );

  const totalIncome = useMemo(
    () =>
      monthTxs
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [monthTxs]
  );

  const totalExpenses = useMemo(
    () =>
      monthTxs
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0),
    [monthTxs]
  );

  const netBalance = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : null;

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories]
  );

  const totalMonthlyBudget = useMemo(
    () => expenseCategories.reduce((sum, c) => sum + c.monthly_budget, 0),
    [expenseCategories]
  );

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTxs) {
      if (tx.type !== "expense") continue;
      map[tx.category_name] = (map[tx.category_name] || 0) + tx.amount;
    }
    return map;
  }, [monthTxs]);

  const categoryRows = useMemo(() => {
    const rows = expenseCategories.map((cat) => {
      const spent = spentByCategory[cat.name] || 0;
      const pct =
        cat.monthly_budget > 0
          ? Math.round((spent / cat.monthly_budget) * 100)
          : spent > 0
          ? 100
          : 0;
      return { ...cat, spent, pct };
    });
    // Include any expenses whose category was renamed or deleted
    const knownNames = new Set(expenseCategories.map((c) => c.name));
    for (const [name, spent] of Object.entries(spentByCategory)) {
      if (!knownNames.has(name) && spent > 0) {
        rows.push({
          id: `orphan-${name}`,
          name,
          type: "expense",
          monthly_budget: 0,
          sort_order: 999,
          spent,
          pct: 100,
        });
      }
    }
    return rows;
  }, [expenseCategories, spentByCategory]);

  const totalSavedGoals = useMemo(
    () => goals.reduce((sum, g) => sum + g.current_amount, 0),
    [goals]
  );
  const totalTargetGoals = useMemo(
    () => goals.reduce((sum, g) => sum + g.target_amount, 0),
    [goals]
  );

  const budgetPct =
    totalMonthlyBudget > 0
      ? Math.min(100, Math.round((totalExpenses / totalMonthlyBudget) * 100))
      : 0;
  const overBudget =
    totalMonthlyBudget > 0 && totalExpenses > totalMonthlyBudget;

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

      {dataError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3">
          {dataError}
        </div>
      )}

      {/* Big Unmistakable Quick-Add Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openQuickAdd("expense")}
          className="min-h-[54px] rounded-2xl bg-navy-700 hover:bg-navy-800 active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
          Expense
        </button>
        <button
          type="button"
          onClick={() => openQuickAdd("income")}
          className="min-h-[54px] rounded-2xl bg-forest-600 hover:bg-forest-700 active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
          Income
        </button>
      </div>

      {/* Hero Monthly Summary Card */}
      <section className="rounded-3xl bg-navy-700 text-white p-5 shadow-md space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-navy-200 uppercase tracking-wider">
              Net Available This Month
            </p>
            <p className="text-3xl font-bold tracking-tight mt-0.5">
              {formatCurrency(netBalance)}
            </p>
          </div>
          {savingsRate !== null && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                savingsRate >= 0
                  ? "bg-forest-600/90 text-white"
                  : "bg-red-500/90 text-white"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              {savingsRate}% saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="flex items-center gap-1.5 text-forest-200 text-xs font-medium">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Income
            </div>
            <p className="text-lg font-bold mt-0.5">
              {formatCurrency(totalIncome)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="flex items-center gap-1.5 text-amber-200 text-xs font-medium">
              <ArrowUpRight className="w-3.5 h-3.5" />
              Expenses
            </div>
            <p className="text-lg font-bold mt-0.5">
              {formatCurrency(totalExpenses)}
            </p>
          </div>
        </div>

        {/* Overall Monthly Budget Progress */}
        {totalMonthlyBudget > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-navy-200 font-medium">
                Monthly Budget Used
              </span>
              <span className="font-semibold">
                {formatCurrency(totalExpenses, false)} /{" "}
                {formatCurrency(totalMonthlyBudget, false)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  overBudget
                    ? "bg-rose-400"
                    : budgetPct >= 85
                    ? "bg-amber-400"
                    : "bg-forest-500"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            {overBudget && (
              <p className="text-[11px] text-rose-200 flex items-center gap-1 pt-0.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Over monthly budget by{" "}
                {formatCurrency(totalExpenses - totalMonthlyBudget)}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Savings Goals Mini-Banner (if goals exist) */}
      {goals.length > 0 && (
        <Link
          href="/goals"
          className="block bg-forest-50 border border-forest-200/90 rounded-3xl p-4 hover:border-forest-500 transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-forest-600 text-white flex items-center justify-center shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-forest-800">
                  Savings Goals ({goals.length})
                </p>
                <p className="text-sm font-bold text-navy-700">
                  {formatCurrency(totalSavedGoals, false)}{" "}
                  <span className="text-xs font-medium text-stone-500">
                    of {formatCurrency(totalTargetGoals, false)}
                  </span>
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-forest-700 shrink-0" />
          </div>
        </Link>
      )}

      {/* Category Budgets */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-navy-700">
            Category Budgets
          </h2>
          <Link
            href="/settings"
            className="text-xs font-semibold text-forest-700 hover:underline"
          >
            Edit Budgets
          </Link>
        </div>

        {loadingData ? (
          <div className="space-y-3">
            <div className="h-10 bg-stone-100 rounded-xl animate-pulse" />
            <div className="h-10 bg-stone-100 rounded-xl animate-pulse" />
            <div className="h-10 bg-stone-100 rounded-xl animate-pulse" />
          </div>
        ) : (
          <div className="space-y-3.5">
            {categoryRows.map((cat) => {
              const isOver =
                cat.monthly_budget > 0 && cat.spent > cat.monthly_budget;
              const isNear =
                !isOver && cat.monthly_budget > 0 && cat.pct >= 85;
              const barWidth = Math.min(100, cat.pct);
              return (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-stone-800 truncate flex items-center gap-1.5">
                      {cat.name}
                      {isOver && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          Over
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-semibold text-stone-600 shrink-0">
                      <span
                        className={
                          isOver ? "text-rose-700 font-bold" : "text-navy-700"
                        }
                      >
                        {formatCurrency(cat.spent, false)}
                      </span>
                      {cat.monthly_budget > 0 && (
                        <span className="text-stone-400">
                          {" "}
                          / {formatCurrency(cat.monthly_budget, false)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isOver
                          ? "bg-rose-500"
                          : isNear
                          ? "bg-amber-500"
                          : "bg-forest-600"
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-navy-700">
            Recent Activity
          </h2>
          <Link
            href="/transactions"
            className="text-xs font-semibold text-forest-700 hover:underline"
          >
            View All →
          </Link>
        </div>

        {monthTxs.length === 0 ? (
          <p className="text-sm text-stone-400 py-3 text-center">
            No entries logged for {formatMonthLabel(selectedMonth)} yet.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {monthTxs.slice(0, 5).map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  onClick={() => openQuickAdd(tx.type, tx)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 rounded-xl px-1 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-stone-900 truncate">
                        {tx.note || tx.category_name}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-stone-500">
                      <span>{tx.category_name}</span>
                      <span>·</span>
                      <span>{formatShortDate(tx.date)}</span>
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
        )}
      </section>
    </div>
  );
}
