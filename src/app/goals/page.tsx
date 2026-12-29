"use client";

import { useApp } from "@/components/AppProvider";
import {
  addGoalContribution,
  createRecurringItem,
  createSavingsGoal,
  createTransaction,
  deleteRecurringItem,
  deleteSavingsGoal,
} from "@/lib/data-store";
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getMonthKeyFromDate,
  RecurringItem,
  SavingsGoal,
  todayISO,
  TransactionType,
} from "@/lib/types";
import {
  CalendarClock,
  CheckCircle2,
  PiggyBank,
  Plus,
  Repeat,
  Target,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

export default function GoalsAndRecurringPage() {
  const {
    activeProfile,
    selectedMonth,
    categories,
    accounts,
    transactions,
    recurring,
    goals,
    refreshAll,
    showToast,
  } = useApp();

  // Savings Goal creation state
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [goalNotes, setGoalNotes] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);

  // Add funds inline state
  const [fundingGoalId, setFundingGoalId] = useState<string | null>(null);
  const [fundAmount, setFundAmount] = useState("");
  const [fundNote, setFundNote] = useState("");
  const [savingFund, setSavingFund] = useState(false);

  // Recurring creation state
  const [showNewRec, setShowNewRec] = useState(false);
  const [recType, setRecType] = useState<TransactionType>("expense");
  const [recTitle, setRecTitle] = useState("");
  const [recAmount, setRecAmount] = useState("");
  const [recCategory, setRecCategory] = useState("");
  const [recAccount, setRecAccount] = useState("");
  const [recDay, setRecDay] = useState("1");
  const [recFreq, setRecFreq] = useState("Monthly");
  const [savingRec, setSavingRec] = useState(false);
  const [loggingRecId, setLoggingRecId] = useState<string | null>(null);

  const recCategories = useMemo(
    () => categories.filter((c) => c.type === recType),
    [categories, recType]
  );

  // Track which recurring items have already been logged in the selected month
  const loggedRecurringIds = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (
        tx.recurring_id &&
        getMonthKeyFromDate(tx.date) === selectedMonth
      ) {
        set.add(tx.recurring_id);
      }
    }
    return set;
  }, [transactions, selectedMonth]);

  const totalSaved = useMemo(
    () => goals.reduce((sum, g) => sum + g.current_amount, 0),
    [goals]
  );
  const totalTarget = useMemo(
    () => goals.reduce((sum, g) => sum + g.target_amount, 0),
    [goals]
  );

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    const target = Number(goalTarget.replace(/[^0-9.]/g, ""));
    const current = Number(goalCurrent.replace(/[^0-9.]/g, "")) || 0;
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) {
      showToast("Enter a goal name and target amount.");
      return;
    }
    setSavingGoal(true);
    try {
      await createSavingsGoal({
        name: goalName.trim(),
        target_amount: target,
        current_amount: current,
        target_date: goalDate || null,
        notes: goalNotes.trim() || null,
      });
      setGoalName("");
      setGoalTarget("");
      setGoalCurrent("");
      setGoalDate("");
      setGoalNotes("");
      setShowNewGoal(false);
      await refreshAll();
      showToast("Savings goal created!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save goal.");
    } finally {
      setSavingGoal(false);
    }
  }

  async function handleAddFunds(goal: SavingsGoal) {
    if (!activeProfile) return;
    const amt = Number(fundAmount.replace(/[^0-9.-]/g, ""));
    if (!Number.isFinite(amt) || amt === 0) {
      showToast("Enter an amount to add.");
      return;
    }
    setSavingFund(true);
    try {
      await addGoalContribution({
        goal,
        amount: amt,
        date: todayISO(),
        note: fundNote.trim() || null,
        added_by: activeProfile.display_name,
      });
      setFundingGoalId(null);
      setFundAmount("");
      setFundNote("");
      await refreshAll();
      showToast(`Added ${formatCurrency(amt)} to ${goal.name}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add funds.");
    } finally {
      setSavingFund(false);
    }
  }

  async function handleDeleteGoal(goal: SavingsGoal) {
    if (!window.confirm(`Delete savings goal "${goal.name}"?`)) return;
    await deleteSavingsGoal(goal.id);
    await refreshAll();
    showToast("Savings goal removed.");
  }

  async function handleCreateRecurring(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(recAmount.replace(/[^0-9.]/g, ""));
    const cat = recCategory || recCategories[0]?.name || "";
    if (!recTitle.trim() || !Number.isFinite(amt) || amt <= 0 || !cat) {
      showToast("Enter a title, amount, and category.");
      return;
    }
    setSavingRec(true);
    try {
      await createRecurringItem({
        type: recType,
        title: recTitle.trim(),
        amount: amt,
        category_name: cat,
        account_name: recType === "expense" ? recAccount || null : null,
        day_of_month: Number(recDay) || 1,
        frequency: recFreq,
      });
      setRecTitle("");
      setRecAmount("");
      setRecAccount("");
      setShowNewRec(false);
      await refreshAll();
      showToast("Recurring item added!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save recurring item."
      );
    } finally {
      setSavingRec(false);
    }
  }

  async function handleLogRecurring(item: RecurringItem) {
    if (!activeProfile) return;
    setLoggingRecId(item.id);
    try {
      // Build a date inside the selectedMonth using item.day_of_month (clamped to month length)
      const [yStr, mStr] = selectedMonth.split("-");
      const year = Number(yStr);
      const month = Number(mStr);
      const lastDay = new Date(year, month, 0).getDate();
      const safeDay = String(Math.min(item.day_of_month, lastDay)).padStart(
        2,
        "0"
      );
      const dateStr = `${selectedMonth}-${safeDay}`;

      await createTransaction({
        type: item.type,
        amount: item.amount,
        category_name: item.category_name,
        account_name: item.account_name,
        date: dateStr,
        note: item.title,
        added_by: activeProfile.display_name,
        recurring_id: item.id,
      });
      await refreshAll();
      showToast(`Logged "${item.title}" for ${formatMonthLabel(selectedMonth)}!`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not log recurring item."
      );
    } finally {
      setLoggingRecId(null);
    }
  }

  async function handleDeleteRecurring(item: RecurringItem) {
    if (!window.confirm(`Remove recurring item "${item.title}"?`)) return;
    await deleteRecurringItem(item.id);
    await refreshAll();
    showToast("Recurring item removed.");
  }

  return (
    <div className="space-y-6">
      {/* SAVINGS GOALS SECTION */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-forest-600" />
            <h1 className="text-lg font-bold text-navy-700">Savings Goals</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowNewGoal((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Goal
          </button>
        </div>

        {goals.length > 0 && (
          <div className="rounded-3xl bg-forest-700 text-white p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-forest-200 font-semibold">
                Total Saved Across Goals
              </p>
              <p className="text-2xl font-bold mt-0.5">
                {formatCurrency(totalSaved)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-forest-200">Combined Target</p>
              <p className="text-sm font-bold">
                {formatCurrency(totalTarget, false)}
              </p>
            </div>
          </div>
        )}

        {showNewGoal && (
          <form
            onSubmit={handleCreateGoal}
            className="bg-white rounded-3xl border border-forest-200 p-4 shadow-sm space-y-3"
          >
            <h2 className="text-sm font-bold text-navy-700">
              Create Savings Goal
            </h2>
            <input
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Goal name (e.g., Emergency Fund, Vacation)"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-stone-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                inputMode="decimal"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="Target $ (e.g., 5000)"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                inputMode="decimal"
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
                placeholder="Saved so far $ (optional)"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-xs text-stone-700"
              />
              <input
                type="text"
                value={goalNotes}
                onChange={(e) => setGoalNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewGoal(false)}
                className="px-3.5 py-2 text-xs font-semibold text-stone-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGoal}
                className="px-4 py-2 rounded-xl bg-forest-600 text-white text-xs font-semibold"
              >
                {savingGoal ? "Saving..." : "Save Goal"}
              </button>
            </div>
          </form>
        )}

        {goals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 text-center space-y-2">
            <Target className="w-8 h-8 text-forest-600/50 mx-auto" />
            <p className="text-sm font-semibold text-navy-700">
              No savings goals yet
            </p>
            <p className="text-xs text-stone-500">
              Add an Emergency Fund, Vacation, or Home Project goal to track
              your progress together.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((goal) => {
              const pct = Math.min(
                100,
                Math.round((goal.current_amount / goal.target_amount) * 100)
              );
              const remaining = Math.max(
                0,
                goal.target_amount - goal.current_amount
              );
              const isFunding = fundingGoalId === goal.id;

              return (
                <div
                  key={goal.id}
                  className="bg-white rounded-3xl border border-stone-200/80 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-navy-700">
                        {goal.name}
                      </h3>
                      {goal.notes && (
                        <p className="text-xs text-stone-500">{goal.notes}</p>
                      )}
                      {goal.target_date && (
                        <p className="text-[11px] text-stone-400 mt-0.5 inline-flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" />
                          Target: {formatShortDate(goal.target_date)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(goal)}
                      aria-label="Delete goal"
                      className="p-2 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-bold text-forest-700">
                        {formatCurrency(goal.current_amount, false)}
                      </span>
                      <span className="text-xs font-semibold text-stone-500">
                        {pct}% of {formatCurrency(goal.target_amount, false)}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-forest-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-stone-400">
                      {remaining > 0
                        ? `${formatCurrency(remaining, false)} left to reach goal`
                        : "Goal reached!"}
                    </p>
                  </div>

                  {isFunding ? (
                    <div className="p-3 rounded-2xl bg-forest-50 border border-forest-200 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          autoFocus
                          value={fundAmount}
                          onChange={(e) => setFundAmount(e.target.value)}
                          placeholder="Amount $"
                          className="min-h-[40px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
                        />
                        <input
                          type="text"
                          value={fundNote}
                          onChange={(e) => setFundNote(e.target.value)}
                          placeholder="Note (optional)"
                          className="min-h-[40px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setFundingGoalId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-stone-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingFund}
                          onClick={() => handleAddFunds(goal)}
                          className="px-4 py-1.5 rounded-xl bg-forest-600 text-white text-xs font-semibold"
                        >
                          {savingFund ? "Adding..." : "Confirm Deposit"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setFundingGoalId(goal.id);
                        setFundAmount("");
                        setFundNote("");
                      }}
                      className="w-full min-h-[42px] rounded-2xl bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Funds
                    </button>
                  )}

                  {goal.contributions && goal.contributions.length > 0 && (
                    <div className="pt-2 border-t border-stone-100 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                        Recent Contributions
                      </p>
                      {goal.contributions.slice(0, 3).map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between text-xs text-stone-600"
                        >
                          <span>
                            <span className="font-semibold text-navy-700">
                              {c.added_by}
                            </span>
                            {c.note ? ` · ${c.note}` : ""} ·{" "}
                            <span className="text-stone-400">
                              {formatShortDate(c.date)}
                            </span>
                          </span>
                          <span className="font-bold text-forest-700">
                            +{formatCurrency(c.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* RECURRING BILLS & INCOME SECTION */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-navy-700" />
            <h2 className="text-lg font-bold text-navy-700">
              Recurring Items
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowNewRec((v) => !v);
              if (!recCategory && recCategories[0]) {
                setRecCategory(recCategories[0].name);
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-navy-700 hover:bg-navy-800 text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Recurring
          </button>
        </div>

        <p className="text-xs text-stone-500">
          One-tap log predictable paychecks, mortgage, and monthly bills into{" "}
          <strong className="text-navy-700">
            {formatMonthLabel(selectedMonth)}
          </strong>
          .
        </p>

        {showNewRec && (
          <form
            onSubmit={handleCreateRecurring}
            className="bg-white rounded-3xl border border-navy-200 p-4 shadow-sm space-y-3"
          >
            <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setRecType(t);
                    const first = categories.find((c) => c.type === t);
                    setRecCategory(first?.name || "");
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    recType === t
                      ? t === "expense"
                        ? "bg-navy-700 text-white"
                        : "bg-forest-600 text-white"
                      : "text-stone-600"
                  }`}
                >
                  {t === "expense" ? "Recurring Expense" : "Recurring Income"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                placeholder="Name (e.g., Mortgage, Paycheck)"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                inputMode="decimal"
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
                placeholder="Amount $"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={recCategory || recCategories[0]?.name || ""}
                onChange={(e) => setRecCategory(e.target.value)}
                className="min-h-[42px] px-2.5 rounded-xl border border-stone-300 bg-white text-sm"
              >
                {recCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={31}
                value={recDay}
                onChange={(e) => setRecDay(e.target.value)}
                placeholder="Day of month (1-31)"
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            {recType === "expense" && accounts.length > 0 && (
              <select
                value={recAccount}
                onChange={(e) => setRecAccount(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white text-sm"
              >
                <option value="">Paid From (optional)</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center justify-between gap-2">
              <select
                value={recFreq}
                onChange={(e) => setRecFreq(e.target.value)}
                className="min-h-[38px] px-2.5 rounded-xl border border-stone-200 bg-white text-xs"
              >
                <option value="Monthly">Monthly</option>
                <option value="Biweekly">Biweekly</option>
                <option value="Weekly">Weekly</option>
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewRec(false)}
                  className="px-3 py-2 text-xs font-semibold text-stone-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRec}
                  className="px-4 py-2 rounded-xl bg-navy-700 text-white text-xs font-semibold"
                >
                  {savingRec ? "Saving..." : "Save Item"}
                </button>
              </div>
            </div>
          </form>
        )}

        {recurring.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200/80 p-6 text-center text-xs text-stone-400">
            No recurring items set up yet. Add your paychecks, mortgage, or
            monthly bills for 1-tap logging.
          </div>
        ) : (
          <div className="space-y-2.5">
            {recurring.map((item) => {
              const alreadyLogged = loggedRecurringIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-stone-200/80 p-3.5 shadow-xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-bold text-navy-700 truncate">
                        {item.title}
                      </p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.type === "income"
                            ? "bg-forest-50 text-forest-700"
                            : "bg-navy-50 text-navy-700"
                        }`}
                      >
                        {item.type === "income" ? "+" : "−"}
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {item.category_name} · Day {item.day_of_month} ·{" "}
                      {item.frequency}
                      {item.account_name ? ` · ${item.account_name}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {alreadyLogged ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-forest-50 text-forest-700 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Logged
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={loggingRecId === item.id}
                        onClick={() => handleLogRecurring(item)}
                        className="px-3 py-1.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold transition"
                      >
                        {loggingRecId === item.id ? "..." : "Log Now"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRecurring(item)}
                      aria-label="Remove recurring item"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
