"use client";

import { useApp } from "@/components/AppProvider";
import {
  createAccount,
  createCategory,
  deleteAccount,
  deleteCategory,
  downloadTransactionsCsv,
  updateCategory,
  updateProfile,
} from "@/lib/data-store";
import { hashPin } from "@/lib/pin-crypto";
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKeyFromDate,
} from "@/lib/types";
import {
  Download,
  Eye,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
  UserCog,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

export default function SettingsPage() {
  const {
    activeProfile,
    signOut,
    refreshProfiles,
    selectedMonth,
    largeText,
    setLargeText,
    categories,
    accounts,
    transactions,
    refreshAll,
    showToast,
  } = useApp();

  // Category creation
  const [newExpName, setNewExpName] = useState("");
  const [newExpBudget, setNewExpBudget] = useState("");
  const [newIncName, setNewIncName] = useState("");
  const [newAccName, setNewAccName] = useState("");

  // Local budget input edits keyed by category ID
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});

  // Profile / PIN update
  const [profileName, setProfileName] = useState(
    activeProfile?.display_name || ""
  );
  const [newPin, setNewPin] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories]
  );
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === "income"),
    [categories]
  );
  const totalBudget = useMemo(
    () => expenseCategories.reduce((sum, c) => sum + c.monthly_budget, 0),
    [expenseCategories]
  );

  async function handleBudgetCommit(catId: string, currentBudget: number) {
    const raw = budgetDrafts[catId];
    if (raw === undefined) return;
    const parsed = Math.max(0, Number(raw.replace(/[^0-9.]/g, "")) || 0);
    setBudgetDrafts((prev) => {
      const next = { ...prev };
      delete next[catId];
      return next;
    });
    if (parsed === currentBudget) return;
    await updateCategory(catId, { monthly_budget: parsed });
    await refreshAll();
    showToast("Monthly budget updated.");
  }

  async function handleAddExpenseCat(e: React.FormEvent) {
    e.preventDefault();
    if (!newExpName.trim()) return;
    await createCategory({
      name: newExpName.trim(),
      type: "expense",
      monthly_budget: Number(newExpBudget.replace(/[^0-9.]/g, "")) || 0,
    });
    setNewExpName("");
    setNewExpBudget("");
    await refreshAll();
    showToast("Expense category added.");
  }

  async function handleAddIncomeCat(e: React.FormEvent) {
    e.preventDefault();
    if (!newIncName.trim()) return;
    await createCategory({
      name: newIncName.trim(),
      type: "income",
      monthly_budget: 0,
    });
    setNewIncName("");
    await refreshAll();
    showToast("Income category added.");
  }

  async function handleDeleteCat(id: string, name: string) {
    if (!window.confirm(`Remove category "${name}"? Past entries will stay intact.`))
      return;
    await deleteCategory(id);
    await refreshAll();
    showToast("Category removed.");
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!newAccName.trim()) return;
    try {
      await createAccount(newAccName.trim());
      setNewAccName("");
      await refreshAll();
      showToast("Account added.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add account.");
    }
  }

  async function handleDeleteAccount(id: string, name: string) {
    if (!window.confirm(`Remove "${name}" from Paid From options?`)) return;
    await deleteAccount(id);
    await refreshAll();
    showToast("Account removed.");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProfile) return;
    const patch: { display_name?: string; pin_hash?: string } = {};
    if (
      profileName.trim() &&
      profileName.trim() !== activeProfile.display_name
    ) {
      patch.display_name = profileName.trim();
    }
    if (newPin.trim()) {
      if (newPin.trim().length < 4) {
        showToast("PIN must be at least 4 digits.");
        return;
      }
      patch.pin_hash = await hashPin(newPin.trim());
    }
    if (Object.keys(patch).length === 0) {
      showToast("No profile changes to save.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile(activeProfile.id, patch);
      setNewPin("");
      await refreshProfiles();
      showToast("Profile updated!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  function handleExportMonthCsv() {
    const monthTxs = transactions.filter(
      (t) => getMonthKeyFromDate(t.date) === selectedMonth
    );
    if (monthTxs.length === 0) {
      showToast(`No entries to export for ${formatMonthLabel(selectedMonth)}.`);
      return;
    }
    downloadTransactionsCsv(monthTxs, `yurkfinance-${selectedMonth}.csv`);
    showToast("Monthly CSV downloaded!");
  }

  function handleExportAllCsv() {
    if (transactions.length === 0) {
      showToast("No transactions to export yet.");
      return;
    }
    downloadTransactionsCsv(transactions, "yurkfinance-all-transactions.csv");
    showToast("Full CSV backup downloaded!");
  }

  return (
    <div className="space-y-5">
      {/* EXPENSE CATEGORIES & MONTHLY BUDGETS */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-bold text-navy-700">
              Expense Categories &amp; Budgets
            </h1>
            <p className="text-xs text-stone-400">
              Total Monthly Budget:{" "}
              <strong className="text-forest-700">
                {formatCurrency(totalBudget)}
              </strong>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {expenseCategories.map((cat) => {
            const val =
              budgetDrafts[cat.id] !== undefined
                ? budgetDrafts[cat.id]
                : String(cat.monthly_budget);
            return (
              <div
                key={cat.id}
                className="flex items-center gap-2 py-1.5 border-b border-stone-100 last:border-0"
              >
                <span className="flex-1 text-sm font-medium text-stone-800 truncate">
                  {cat.name}
                </span>
                <div className="relative w-28 shrink-0">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400 font-semibold">
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={val}
                    onChange={(e) =>
                      setBudgetDrafts((prev) => ({
                        ...prev,
                        [cat.id]: e.target.value,
                      }))
                    }
                    onBlur={() =>
                      handleBudgetCommit(cat.id, cat.monthly_budget)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-full min-h-[38px] pl-6 pr-2.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm font-semibold text-navy-700 text-right focus:outline-none focus:ring-2 focus:ring-forest-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCat(cat.id, cat.name)}
                  aria-label={`Remove ${cat.name}`}
                  className="p-2 text-stone-400 hover:text-red-600 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddExpenseCat} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newExpName}
            onChange={(e) => setNewExpName(e.target.value)}
            placeholder="New expense category"
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
          />
          <input
            type="text"
            inputMode="decimal"
            value={newExpBudget}
            onChange={(e) => setNewExpBudget(e.target.value)}
            placeholder="$ Budget"
            className="w-24 min-h-[42px] px-2.5 rounded-xl border border-stone-300 text-sm"
          />
          <button
            type="submit"
            disabled={!newExpName.trim()}
            aria-label="Add expense category"
            className="min-w-[42px] min-h-[42px] rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* INCOME CATEGORIES */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-navy-700">Income Categories</h2>
        <div className="flex flex-wrap gap-2">
          {incomeCategories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-forest-50 border border-forest-200 text-xs font-semibold text-forest-800"
            >
              {cat.name}
              <button
                type="button"
                onClick={() => handleDeleteCat(cat.id, cat.name)}
                aria-label={`Remove ${cat.name}`}
                className="p-0.5 rounded-full hover:bg-forest-200/70 text-forest-700"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={handleAddIncomeCat} className="flex gap-2">
          <input
            type="text"
            value={newIncName}
            onChange={(e) => setNewIncName(e.target.value)}
            placeholder="Add income category (e.g., Freelance)"
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
          />
          <button
            type="submit"
            disabled={!newIncName.trim()}
            aria-label="Add income category"
            className="min-w-[42px] min-h-[42px] rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* PAID FROM ACCOUNTS */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-navy-700" />
          <h2 className="text-base font-bold text-navy-700">
            &ldquo;Paid From&rdquo; Accounts
          </h2>
        </div>
        <p className="text-xs text-stone-500">
          Optional tags for where an expense came out of.
        </p>
        <div className="flex flex-wrap gap-2">
          {accounts.map((acc) => (
            <span
              key={acc.id}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-xs font-semibold text-stone-700"
            >
              {acc.name}
              <button
                type="button"
                onClick={() => handleDeleteAccount(acc.id, acc.name)}
                aria-label={`Remove ${acc.name}`}
                className="p-0.5 rounded-full hover:bg-stone-200 text-stone-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={handleAddAccount} className="flex gap-2">
          <input
            type="text"
            value={newAccName}
            onChange={(e) => setNewAccName(e.target.value)}
            placeholder="Add account or card (e.g., Joint Checking)"
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
          />
          <button
            type="submit"
            disabled={!newAccName.trim()}
            aria-label="Add account"
            className="min-w-[42px] min-h-[42px] rounded-xl bg-navy-700 hover:bg-navy-800 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* ACCESSIBILITY */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Eye className="w-5 h-5 text-forest-600 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-navy-700">
              Larger Text Mode
            </h2>
            <p className="text-xs text-stone-500">
              Increases text size on this device for easier reading.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLargeText(!largeText)}
          aria-pressed={largeText}
          className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
            largeText ? "bg-forest-600" : "bg-stone-300"
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
              largeText ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </section>

      {/* EXPORT CSV */}
      <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-navy-700" />
          <h2 className="text-base font-bold text-navy-700">Export CSV</h2>
        </div>
        <p className="text-xs text-stone-500">
          Download a clean spreadsheet copy for local backup or tax prep in
          Excel.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportMonthCsv}
            className="min-h-[42px] rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-navy-700 px-3 transition"
          >
            Export {formatMonthLabel(selectedMonth)}
          </button>
          <button
            type="button"
            onClick={handleExportAllCsv}
            className="min-h-[42px] rounded-2xl bg-navy-700 hover:bg-navy-800 text-xs font-semibold text-white px-3 transition"
          >
            Export All Time
          </button>
        </div>
      </section>

      {/* PROFILE & PIN */}
      {activeProfile && (
        <section className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <UserCog className="w-4 h-4 text-navy-700" />
            <h2 className="text-base font-bold text-navy-700">
              Your Profile ({activeProfile.display_name})
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Change PIN (optional)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Enter new 4+ digit PIN"
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[44px] rounded-2xl bg-forest-600 hover:bg-forest-700 text-white text-sm font-semibold transition"
            >
              {savingProfile ? "Saving..." : "Save Profile Changes"}
            </button>
          </form>

          <button
            type="button"
            onClick={signOut}
            className="w-full min-h-[44px] rounded-2xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            Switch Profile / Sign Out
          </button>
        </section>
      )}
    </div>
  );
}
