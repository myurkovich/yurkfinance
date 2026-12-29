"use client";

import {
  fetchAccounts,
  fetchCategories,
  fetchProfiles,
  fetchRecurringItems,
  fetchSavingsGoals,
  fetchTransactions,
} from "@/lib/data-store";
import {
  Category,
  getCurrentMonthKey,
  PaymentAccount,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserProfile,
} from "@/lib/types";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const SESSION_KEY = "yf_active_profile_id_v1";
const LARGE_TEXT_KEY = "yf_large_text_v1";

interface QuickAddState {
  open: boolean;
  type: TransactionType;
  editing: Transaction | null;
}

interface AppContextValue {
  profiles: UserProfile[];
  activeProfile: UserProfile | null;
  authReady: boolean;
  signInProfile: (profile: UserProfile, staySignedIn: boolean) => void;
  signOut: () => void;
  refreshProfiles: () => Promise<void>;

  selectedMonth: string;
  setSelectedMonth: React.Dispatch<React.SetStateAction<string>>;

  largeText: boolean;
  setLargeText: (enabled: boolean) => void;

  categories: Category[];
  accounts: PaymentAccount[];
  transactions: Transaction[];
  recurring: RecurringItem[];
  goals: SavingsGoal[];
  loadingData: boolean;
  dataError: string | null;
  refreshAll: () => Promise<void>;

  quickAdd: QuickAddState;
  openQuickAdd: (type: TransactionType, editing?: Transaction | null) => void;
  closeQuickAdd: () => void;

  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<string>(
    getCurrentMonthKey()
  );
  const [largeText, setLargeTextState] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [quickAdd, setQuickAdd] = useState<QuickAddState>({
    open: false,
    type: "expense",
    editing: null,
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Load large text preference
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LARGE_TEXT_KEY) === "1";
      setLargeTextState(saved);
      document.documentElement.classList.toggle("yf-large-text", saved);
    } catch {
      // ignore
    }
  }, []);

  const setLargeText = useCallback((enabled: boolean) => {
    setLargeTextState(enabled);
    try {
      window.localStorage.setItem(LARGE_TEXT_KEY, enabled ? "1" : "0");
      document.documentElement.classList.toggle("yf-large-text", enabled);
    } catch {
      // ignore
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    const list = await fetchProfiles();
    setProfiles(list);
    setActiveProfile((prev) => {
      if (!prev) return prev;
      return list.find((p) => p.id === prev.id) || prev;
    });
  }, []);

  // Initial profile fetch + restore saved session
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const list = await fetchProfiles();
        if (!mounted) return;
        setProfiles(list);
        let savedId: string | null = null;
        try {
          savedId =
            window.localStorage.getItem(SESSION_KEY) ||
            window.sessionStorage.getItem(SESSION_KEY);
        } catch {
          // ignore
        }
        if (savedId) {
          const found = list.find((p) => p.id === savedId) || null;
          if (found) setActiveProfile(found);
        }
      } catch (err) {
        if (mounted) {
          setDataError(
            err instanceof Error ? err.message : "Could not load profiles."
          );
        }
      } finally {
        if (mounted) setAuthReady(true);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [cats, accs, txs, recs, gls] = await Promise.all([
        fetchCategories(),
        fetchAccounts(),
        fetchTransactions(),
        fetchRecurringItems(),
        fetchSavingsGoals(),
      ]);
      setCategories(cats);
      setAccounts(accs);
      setTransactions(txs);
      setRecurring(recs);
      setGoals(gls);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : "Failed to load budget data."
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (activeProfile) {
      void refreshAll();
    }
  }, [activeProfile, refreshAll]);

  const signInProfile = useCallback(
    (profile: UserProfile, staySignedIn: boolean) => {
      setActiveProfile(profile);
      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? profile : p))
      );
      try {
        window.localStorage.removeItem(SESSION_KEY);
        window.sessionStorage.removeItem(SESSION_KEY);
        if (staySignedIn) {
          window.localStorage.setItem(SESSION_KEY, profile.id);
        } else {
          window.sessionStorage.setItem(SESSION_KEY, profile.id);
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const signOut = useCallback(() => {
    setActiveProfile(null);
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const openQuickAdd = useCallback(
    (type: TransactionType, editing: Transaction | null = null) => {
      setQuickAdd({ open: true, type, editing });
    },
    []
  );

  const closeQuickAdd = useCallback(() => {
    setQuickAdd((prev) => ({ ...prev, open: false, editing: null }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        profiles,
        activeProfile,
        authReady,
        signInProfile,
        signOut,
        refreshProfiles,
        selectedMonth,
        setSelectedMonth,
        largeText,
        setLargeText,
        categories,
        accounts,
        transactions,
        recurring,
        goals,
        loadingData,
        dataError,
        refreshAll,
        quickAdd,
        openQuickAdd,
        closeQuickAdd,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
