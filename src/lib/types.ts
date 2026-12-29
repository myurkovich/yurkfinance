export const APP_NAME = "YurkFinance";

export type TransactionType = "expense" | "income";

export interface UserProfile {
  id: string;
  slug: string;
  display_name: string;
  avatar_color: string;
  pin_hash: string | null;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  monthly_budget: number;
  sort_order: number;
}

export interface PaymentAccount {
  id: string;
  name: string;
  sort_order: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category_name: string;
  account_name: string | null;
  date: string; // YYYY-MM-DD
  note: string | null;
  added_by: string;
  recurring_id?: string | null;
  created_at?: string;
}

export interface RecurringItem {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category_name: string;
  account_name: string | null;
  day_of_month: number;
  frequency: string;
  created_at?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  notes: string | null;
  created_at?: string;
  contributions?: GoalContribution[];
}

export interface GoalContribution {
  id: string;
  goal_id: string;
  amount: number;
  date: string;
  note: string | null;
  added_by: string;
  created_at?: string;
}

export function formatCurrency(amount: number, showDecimals = true): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(num);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
