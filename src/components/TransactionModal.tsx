"use client";

import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/lib/data-store";
import { todayISO, TransactionType } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "./AppProvider";

export function TransactionModal() {
  const {
    quickAdd,
    closeQuickAdd,
    activeProfile,
    categories,
    accounts,
    refreshAll,
    showToast,
  } = useApp();

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [accountName, setAccountName] = useState<string>("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!quickAdd.open) return;
    setError(null);
    if (quickAdd.editing) {
      setType(quickAdd.editing.type);
      setAmount(String(quickAdd.editing.amount));
      setCategoryName(quickAdd.editing.category_name);
      setAccountName(quickAdd.editing.account_name || "");
      setDate(quickAdd.editing.date);
      setNote(quickAdd.editing.note || "");
    } else {
      setType(quickAdd.type);
      setAmount("");
      const firstCat = categories.find((c) => c.type === quickAdd.type);
      setCategoryName(firstCat?.name || "");
      setAccountName("");
      setDate(todayISO());
      setNote("");
    }
  }, [quickAdd, categories]);

  // Keep selected category valid when toggling Expense / Income
  useEffect(() => {
    if (!quickAdd.open) return;
    if (
      filteredCategories.length > 0 &&
      !filteredCategories.some((c) => c.name === categoryName)
    ) {
      setCategoryName(filteredCategories[0].name);
    }
  }, [filteredCategories, categoryName, quickAdd.open]);

  if (!quickAdd.open || !activeProfile) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid dollar amount.");
      return;
    }
    if (!categoryName) {
      setError("Please select a category.");
      return;
    }

    setSaving(true);
    try {
      if (quickAdd.editing) {
        await updateTransaction(quickAdd.editing.id, {
          type,
          amount: Math.round(parsedAmount * 100) / 100,
          category_name: categoryName,
          account_name: type === "expense" ? accountName || null : null,
          date,
          note: note.trim() || null,
        });
        showToast("Transaction updated.");
      } else {
        await createTransaction({
          type,
          amount: Math.round(parsedAmount * 100) / 100,
          category_name: categoryName,
          account_name: type === "expense" ? accountName || null : null,
          date,
          note: note.trim() || null,
          added_by: activeProfile!.display_name,
        });
        showToast(
          type === "expense" ? "Expense logged!" : "Income logged!"
        );
      }
      await refreshAll();
      closeQuickAdd();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save entry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!quickAdd.editing) return;
    if (!window.confirm("Delete this transaction? This cannot be undone.")) {
      return;
    }
    setSaving(true);
    try {
      await deleteTransaction(quickAdd.editing.id);
      await refreshAll();
      showToast("Transaction deleted.");
      closeQuickAdd();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-stone-200 shadow-2xl max-h-[92vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy-700">
              {quickAdd.editing
                ? "Edit Entry"
                : type === "expense"
                ? "Add Expense"
                : "Add Income"}
            </h2>
            <p className="text-xs text-stone-400">
              Logged by{" "}
              <span className="font-semibold text-stone-600">
                {quickAdd.editing?.added_by || activeProfile.display_name}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label="Close"
            className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Expense / Income Segmented Toggle */}
        <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`min-h-[42px] rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition ${
              type === "expense"
                ? "bg-navy-700 text-white shadow-sm"
                : "text-stone-600"
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => setType("income")}
            className={`min-h-[42px] rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition ${
              type === "income"
                ? "bg-forest-600 text-white shadow-sm"
                : "text-stone-600"
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            Income
          </button>
        </div>

        <form onSubmit={handleSave} noValidate className="space-y-4">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Amount (USD) *
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-stone-400">
                $
              </span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus={!quickAdd.editing}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[54px] pl-9 pr-4 rounded-2xl border border-stone-300 text-2xl font-bold text-navy-700 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Category *
            </label>
            <select
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-2xl border border-stone-300 bg-white text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-forest-600"
            >
              {filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Paid From (Expenses only) */}
          {type === "expense" && accounts.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Paid From <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc) => {
                  const selected = accountName === acc.name;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() =>
                        setAccountName(selected ? "" : acc.name)
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        selected
                          ? "bg-forest-600 border-forest-600 text-white"
                          : "bg-stone-50 border-stone-200 text-stone-600 hover:border-stone-300"
                      }`}
                    >
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-2xl border border-stone-300 bg-white text-sm text-stone-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Note <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  type === "expense" ? "e.g., Kroger, Target" : "e.g., Biweekly paycheck"
                }
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-stone-300 text-sm text-stone-800"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            {quickAdd.editing && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                aria-label="Delete transaction"
                className="min-w-[48px] min-h-[48px] rounded-2xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center shrink-0"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className={`flex-1 min-h-[48px] rounded-2xl text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 ${
                type === "expense"
                  ? "bg-navy-700 hover:bg-navy-800"
                  : "bg-forest-600 hover:bg-forest-700"
              }`}
            >
              {saving
                ? "Saving..."
                : quickAdd.editing
                ? "Save Changes"
                : type === "expense"
                ? "Save Expense"
                : "Save Income"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
