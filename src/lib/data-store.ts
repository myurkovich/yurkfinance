import { getSupabaseClient } from "./supabase";
import {
  Category,
  GoalContribution,
  PaymentAccount,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserProfile,
} from "./types";

const LS_PROFILES = "yf_demo_profiles_v1";
const LS_CATEGORIES = "yf_demo_categories_v1";
const LS_ACCOUNTS = "yf_demo_accounts_v1";
const LS_TRANSACTIONS = "yf_demo_transactions_v1";
const LS_RECURRING = "yf_demo_recurring_v1";
const LS_GOALS = "yf_demo_goals_v1";
const LS_CONTRIBS = "yf_demo_contribs_v1";

const DEFAULT_PROFILES: UserProfile[] = [
  {
    id: "local-matthew",
    slug: "matthew",
    display_name: "Matthew",
    avatar_color: "#0F2547",
    pin_hash: null,
  },
  {
    id: "local-abby",
    slug: "abby",
    display_name: "Abby",
    avatar_color: "#15803D",
    pin_hash: null,
  },
];

const DEFAULT_ACCOUNTS: PaymentAccount[] = [
  { id: "acc-1", name: "Checking", sort_order: 0 },
  { id: "acc-2", name: "Credit Card", sort_order: 1 },
  { id: "acc-3", name: "Debit Card", sort_order: 2 },
  { id: "acc-4", name: "Savings", sort_order: 3 },
  { id: "acc-5", name: "Cash", sort_order: 4 },
];

const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-e1", name: "Housing & Mortgage", type: "expense", monthly_budget: 2000, sort_order: 0 },
  { id: "cat-e2", name: "Groceries", type: "expense", monthly_budget: 650, sort_order: 1 },
  { id: "cat-e3", name: "Utilities & Internet", type: "expense", monthly_budget: 300, sort_order: 2 },
  { id: "cat-e4", name: "Dining Out", type: "expense", monthly_budget: 250, sort_order: 3 },
  { id: "cat-e5", name: "Gas & Auto", type: "expense", monthly_budget: 250, sort_order: 4 },
  { id: "cat-e6", name: "Baby & Family", type: "expense", monthly_budget: 300, sort_order: 5 },
  { id: "cat-e7", name: "Healthcare", type: "expense", monthly_budget: 150, sort_order: 6 },
  { id: "cat-e8", name: "Subscriptions", type: "expense", monthly_budget: 100, sort_order: 7 },
  { id: "cat-e9", name: "Shopping & Home", type: "expense", monthly_budget: 250, sort_order: 8 },
  { id: "cat-e10", name: "Entertainment", type: "expense", monthly_budget: 150, sort_order: 9 },
  { id: "cat-e11", name: "Miscellaneous", type: "expense", monthly_budget: 150, sort_order: 10 },
  { id: "cat-i1", name: "Paycheck", type: "income", monthly_budget: 0, sort_order: 0 },
  { id: "cat-i2", name: "Bonus", type: "income", monthly_budget: 0, sort_order: 1 },
  { id: "cat-i3", name: "Side Income", type: "income", monthly_budget: 0, sort_order: 2 },
  { id: "cat-i4", name: "Tax Refund", type: "income", monthly_budget: 0, sort_order: 3 },
  { id: "cat-i5", name: "Other Income", type: "income", monthly_budget: 0, sort_order: 4 },
];

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function newLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================
// PROFILES
// ============================================================

export async function fetchProfiles(): Promise<UserProfile[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    return readLS<UserProfile[]>(LS_PROFILES, DEFAULT_PROFILES);
  }
  const { data, error } = await sb
    .from("yf_profiles")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as UserProfile[];
}

export async function updateProfile(
  id: string,
  patch: Partial<Pick<UserProfile, "display_name" | "pin_hash" | "avatar_color">>
): Promise<UserProfile> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<UserProfile[]>(LS_PROFILES, DEFAULT_PROFILES);
    let updated: UserProfile | null = null;
    const next = all.map((p) => {
      if (p.id !== id) return p;
      updated = { ...p, ...patch };
      return updated;
    });
    writeLS(LS_PROFILES, next);
    if (!updated) throw new Error("Profile not found.");
    return updated;
  }
  const { data, error } = await sb
    .from("yf_profiles")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as UserProfile;
}

// ============================================================
// CATEGORIES
// ============================================================

export async function fetchCategories(): Promise<Category[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    return readLS<Category[]>(LS_CATEGORIES, DEFAULT_CATEGORIES);
  }
  const { data, error } = await sb
    .from("yf_categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((c) => ({
    ...c,
    monthly_budget: Number(c.monthly_budget) || 0,
  })) as Category[];
}

export async function createCategory(input: {
  name: string;
  type: TransactionType;
  monthly_budget: number;
}): Promise<Category> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Category[]>(LS_CATEGORIES, DEFAULT_CATEGORIES);
    const created: Category = {
      id: newLocalId("cat"),
      name: input.name.trim(),
      type: input.type,
      monthly_budget: Math.max(0, Number(input.monthly_budget) || 0),
      sort_order: all.filter((c) => c.type === input.type).length,
    };
    writeLS(LS_CATEGORIES, [...all, created]);
    return created;
  }
  const { data, error } = await sb
    .from("yf_categories")
    .insert({
      name: input.name.trim(),
      type: input.type,
      monthly_budget: Math.max(0, Number(input.monthly_budget) || 0),
      sort_order: 99,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, monthly_budget: Number(data.monthly_budget) || 0 } as Category;
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, "name" | "monthly_budget">>
): Promise<Category> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Category[]>(LS_CATEGORIES, DEFAULT_CATEGORIES);
    let updated: Category | null = null;
    const next = all.map((c) => {
      if (c.id !== id) return c;
      updated = {
        ...c,
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.monthly_budget !== undefined
          ? { monthly_budget: Math.max(0, Number(patch.monthly_budget) || 0) }
          : {}),
      };
      return updated;
    });
    writeLS(LS_CATEGORIES, next);
    if (!updated) throw new Error("Category not found.");
    return updated;
  }
  const cleanPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) cleanPatch.name = patch.name.trim();
  if (patch.monthly_budget !== undefined) {
    cleanPatch.monthly_budget = Math.max(0, Number(patch.monthly_budget) || 0);
  }
  const { data, error } = await sb
    .from("yf_categories")
    .update(cleanPatch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, monthly_budget: Number(data.monthly_budget) || 0 } as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Category[]>(LS_CATEGORIES, DEFAULT_CATEGORIES);
    writeLS(
      LS_CATEGORIES,
      all.filter((c) => c.id !== id)
    );
    return;
  }
  const { error } = await sb.from("yf_categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// ACCOUNTS ("PAID FROM")
// ============================================================

export async function fetchAccounts(): Promise<PaymentAccount[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    return readLS<PaymentAccount[]>(LS_ACCOUNTS, DEFAULT_ACCOUNTS);
  }
  const { data, error } = await sb
    .from("yf_accounts")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []) as PaymentAccount[];
}

export async function createAccount(name: string): Promise<PaymentAccount> {
  const clean = name.trim();
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<PaymentAccount[]>(LS_ACCOUNTS, DEFAULT_ACCOUNTS);
    const created: PaymentAccount = {
      id: newLocalId("acc"),
      name: clean,
      sort_order: all.length,
    };
    writeLS(LS_ACCOUNTS, [...all, created]);
    return created;
  }
  const { data, error } = await sb
    .from("yf_accounts")
    .insert({ name: clean, sort_order: 99 })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as PaymentAccount;
}

export async function deleteAccount(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<PaymentAccount[]>(LS_ACCOUNTS, DEFAULT_ACCOUNTS);
    writeLS(
      LS_ACCOUNTS,
      all.filter((a) => a.id !== id)
    );
    return;
  }
  const { error } = await sb.from("yf_accounts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// TRANSACTIONS
// ============================================================

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category_name: string;
  account_name: string | null;
  date: string;
  note: string | null;
  added_by: string;
  recurring_id?: string | null;
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Transaction[]>(LS_TRANSACTIONS, []);
    return [...all].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.created_at || "").localeCompare(a.created_at || "");
    });
  }
  const { data, error } = await sb
    .from("yf_transactions")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map((t) => ({
    ...t,
    amount: Number(t.amount) || 0,
  })) as Transaction[];
}

export async function createTransaction(
  input: TransactionInput
): Promise<Transaction> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Transaction[]>(LS_TRANSACTIONS, []);
    const created: Transaction = {
      id: newLocalId("tx"),
      ...input,
      amount: Math.max(0, Number(input.amount) || 0),
      created_at: new Date().toISOString(),
    };
    writeLS(LS_TRANSACTIONS, [created, ...all]);
    return created;
  }
  const { data, error } = await sb
    .from("yf_transactions")
    .insert({
      type: input.type,
      amount: Math.max(0, Number(input.amount) || 0),
      category_name: input.category_name,
      account_name: input.account_name || null,
      date: input.date,
      note: input.note?.trim() || null,
      added_by: input.added_by,
      recurring_id: input.recurring_id || null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, amount: Number(data.amount) || 0 } as Transaction;
}

export async function updateTransaction(
  id: string,
  input: Partial<TransactionInput>
): Promise<Transaction> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Transaction[]>(LS_TRANSACTIONS, []);
    let updated: Transaction | null = null;
    const next = all.map((t) => {
      if (t.id !== id) return t;
      updated = {
        ...t,
        ...input,
        amount:
          input.amount !== undefined
            ? Math.max(0, Number(input.amount) || 0)
            : t.amount,
      };
      return updated;
    });
    writeLS(LS_TRANSACTIONS, next);
    if (!updated) throw new Error("Transaction not found.");
    return updated;
  }
  const payload: Record<string, unknown> = { ...input };
  if (input.amount !== undefined) {
    payload.amount = Math.max(0, Number(input.amount) || 0);
  }
  const { data, error } = await sb
    .from("yf_transactions")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, amount: Number(data.amount) || 0 } as Transaction;
}

export async function deleteTransaction(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<Transaction[]>(LS_TRANSACTIONS, []);
    writeLS(
      LS_TRANSACTIONS,
      all.filter((t) => t.id !== id)
    );
    return;
  }
  const { error } = await sb.from("yf_transactions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// RECURRING ITEMS
// ============================================================

export async function fetchRecurringItems(): Promise<RecurringItem[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    return readLS<RecurringItem[]>(LS_RECURRING, []);
  }
  const { data, error } = await sb
    .from("yf_recurring")
    .select("*")
    .order("day_of_month", { ascending: true })
    .order("title", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    ...r,
    amount: Number(r.amount) || 0,
  })) as RecurringItem[];
}

export async function createRecurringItem(input: {
  type: TransactionType;
  title: string;
  amount: number;
  category_name: string;
  account_name: string | null;
  day_of_month: number;
  frequency: string;
}): Promise<RecurringItem> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<RecurringItem[]>(LS_RECURRING, []);
    const created: RecurringItem = {
      id: newLocalId("rec"),
      ...input,
      title: input.title.trim(),
      amount: Math.max(0, Number(input.amount) || 0),
      day_of_month: Math.min(31, Math.max(1, Number(input.day_of_month) || 1)),
      created_at: new Date().toISOString(),
    };
    writeLS(LS_RECURRING, [...all, created]);
    return created;
  }
  const { data, error } = await sb
    .from("yf_recurring")
    .insert({
      type: input.type,
      title: input.title.trim(),
      amount: Math.max(0, Number(input.amount) || 0),
      category_name: input.category_name,
      account_name: input.account_name || null,
      day_of_month: Math.min(31, Math.max(1, Number(input.day_of_month) || 1)),
      frequency: input.frequency || "Monthly",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return { ...data, amount: Number(data.amount) || 0 } as RecurringItem;
}

export async function deleteRecurringItem(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<RecurringItem[]>(LS_RECURRING, []);
    writeLS(
      LS_RECURRING,
      all.filter((r) => r.id !== id)
    );
    return;
  }
  const { error } = await sb.from("yf_recurring").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// SAVINGS GOALS & CONTRIBUTIONS
// ============================================================

export async function fetchSavingsGoals(): Promise<SavingsGoal[]> {
  const sb = getSupabaseClient();
  if (!sb) {
    const goals = readLS<SavingsGoal[]>(LS_GOALS, []);
    const contribs = readLS<GoalContribution[]>(LS_CONTRIBS, []);
    return goals.map((g) => ({
      ...g,
      contributions: contribs
        .filter((c) => c.goal_id === g.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    }));
  }
  const { data, error } = await sb
    .from("yf_savings_goals")
    .select("*, contributions:yf_goal_contributions(*)")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((g) => ({
    ...g,
    target_amount: Number(g.target_amount) || 0,
    current_amount: Number(g.current_amount) || 0,
    contributions: Array.isArray(g.contributions)
      ? [...g.contributions]
          .map((c: GoalContribution) => ({
            ...c,
            amount: Number(c.amount) || 0,
          }))
          .sort((a: GoalContribution, b: GoalContribution) =>
            b.date.localeCompare(a.date)
          )
      : [],
  })) as SavingsGoal[];
}

export async function createSavingsGoal(input: {
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  notes: string | null;
}): Promise<SavingsGoal> {
  const sb = getSupabaseClient();
  if (!sb) {
    const all = readLS<SavingsGoal[]>(LS_GOALS, []);
    const created: SavingsGoal = {
      id: newLocalId("goal"),
      name: input.name.trim(),
      target_amount: Math.max(1, Number(input.target_amount) || 1),
      current_amount: Math.max(0, Number(input.current_amount) || 0),
      target_date: input.target_date || null,
      notes: input.notes?.trim() || null,
      created_at: new Date().toISOString(),
      contributions: [],
    };
    writeLS(LS_GOALS, [...all, created]);
    return created;
  }
  const { data, error } = await sb
    .from("yf_savings_goals")
    .insert({
      name: input.name.trim(),
      target_amount: Math.max(1, Number(input.target_amount) || 1),
      current_amount: Math.max(0, Number(input.current_amount) || 0),
      target_date: input.target_date || null,
      notes: input.notes?.trim() || null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return {
    ...data,
    target_amount: Number(data.target_amount) || 0,
    current_amount: Number(data.current_amount) || 0,
    contributions: [],
  } as SavingsGoal;
}

export async function addGoalContribution(input: {
  goal: SavingsGoal;
  amount: number;
  date: string;
  note: string | null;
  added_by: string;
}): Promise<void> {
  const delta = Number(input.amount) || 0;
  const nextAmount = Math.max(0, Number((input.goal.current_amount + delta).toFixed(2)));
  const sb = getSupabaseClient();
  if (!sb) {
    const goals = readLS<SavingsGoal[]>(LS_GOALS, []);
    writeLS(
      LS_GOALS,
      goals.map((g) =>
        g.id === input.goal.id ? { ...g, current_amount: nextAmount } : g
      )
    );
    const contribs = readLS<GoalContribution[]>(LS_CONTRIBS, []);
    writeLS(LS_CONTRIBS, [
      {
        id: newLocalId("gc"),
        goal_id: input.goal.id,
        amount: delta,
        date: input.date,
        note: input.note?.trim() || null,
        added_by: input.added_by,
        created_at: new Date().toISOString(),
      },
      ...contribs,
    ]);
    return;
  }

  const { error: cErr } = await sb.from("yf_goal_contributions").insert({
    goal_id: input.goal.id,
    amount: delta,
    date: input.date,
    note: input.note?.trim() || null,
    added_by: input.added_by,
  });
  if (cErr) throw new Error(cErr.message);

  const { error: gErr } = await sb
    .from("yf_savings_goals")
    .update({ current_amount: nextAmount })
    .eq("id", input.goal.id);
  if (gErr) throw new Error(gErr.message);
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) {
    const goals = readLS<SavingsGoal[]>(LS_GOALS, []);
    writeLS(
      LS_GOALS,
      goals.filter((g) => g.id !== id)
    );
    const contribs = readLS<GoalContribution[]>(LS_CONTRIBS, []);
    writeLS(
      LS_CONTRIBS,
      contribs.filter((c) => c.goal_id !== id)
    );
    return;
  }
  const { error } = await sb.from("yf_savings_goals").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================
// CSV EXPORT
// ============================================================

function csvEscape(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTransactionsCsv(
  transactions: Transaction[],
  filename: string
): void {
  const headers = [
    "Date",
    "Type",
    "Category",
    "Amount",
    "Paid From",
    "Added By",
    "Note",
  ];
  const rows = transactions.map((t) => [
    csvEscape(t.date),
    csvEscape(t.type === "income" ? "Income" : "Expense"),
    csvEscape(t.category_name),
    csvEscape(t.amount.toFixed(2)),
    csvEscape(t.account_name || ""),
    csvEscape(t.added_by),
    csvEscape(t.note || ""),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
