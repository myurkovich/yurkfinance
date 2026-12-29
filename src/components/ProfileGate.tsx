"use client";

import { updateProfile } from "@/lib/data-store";
import { hashPin, verifyPin } from "@/lib/pin-crypto";
import { APP_NAME, UserProfile } from "@/lib/types";
import { ArrowLeft, Check, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useApp } from "./AppProvider";

export function ProfileGate() {
  const { profiles, signInProfile, dataError } = useApp();
  const [selected, setSelected] = useState<UserProfile | null>(null);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [staySignedIn, setStaySignedIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFirstSetup = Boolean(selected && !selected.pin_hash);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError(null);

    const cleanPin = pin.trim();
    if (cleanPin.length < 4) {
      setError("Please enter at least a 4-digit PIN.");
      return;
    }

    setSubmitting(true);
    try {
      if (isFirstSetup) {
        if (cleanPin !== confirmPin.trim()) {
          setError("PINs do not match. Please try again.");
          setSubmitting(false);
          return;
        }
        const hashed = await hashPin(cleanPin);
        const updated = await updateProfile(selected.id, { pin_hash: hashed });
        signInProfile(updated, staySignedIn);
      } else {
        const ok = await verifyPin(cleanPin, selected.pin_hash);
        if (!ok) {
          setError("Incorrect PIN. Please try again.");
          setPin("");
          setSubmitting(false);
          return;
        }
        signInProfile(selected, staySignedIn);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-between px-4 py-10">
      <div className="w-full max-w-sm space-y-6 my-auto">
        {/* Centered Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <img
            src="/yurkfinance-icon.png"
            alt={APP_NAME}
            className="w-20 h-20 object-contain"
          />
          <h1 className="text-2xl font-bold text-navy-700 tracking-tight">
            {APP_NAME}
          </h1>
          <p className="text-sm text-stone-500">
            {selected
              ? isFirstSetup
                ? `Welcome, ${selected.display_name}! Create your PIN.`
                : `Enter PIN for ${selected.display_name}`
              : "Choose your profile to continue"}
          </p>
        </div>

        {dataError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3">
            {dataError}
          </div>
        )}

        {!selected ? (
          <div className="grid grid-cols-2 gap-3.5">
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelected(p);
                  setPin("");
                  setConfirmPin("");
                  setError(null);
                }}
                className="bg-white rounded-3xl border border-stone-200/90 hover:border-forest-600 active:scale-[0.98] p-6 shadow-sm flex flex-col items-center gap-3 transition"
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-sm"
                  style={{ backgroundColor: p.avatar_color || "#0F2547" }}
                >
                  {p.display_name.slice(0, 1).toUpperCase()}
                </div>
                <div className="text-center">
                  <p className="text-base font-bold text-navy-700">
                    {p.display_name}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {p.pin_hash ? "PIN protected" : "Set PIN"}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setPin("");
                  setConfirmPin("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-navy-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Switch profile
              </button>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: selected.avatar_color || "#0F2547" }}
              >
                {selected.display_name}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  {isFirstSetup ? "Choose a 4+ Digit PIN" : "Enter PIN"}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl border border-stone-300 text-lg tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-forest-600"
                  />
                </div>
              </div>

              {isFirstSetup && (
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Confirm PIN
                  </label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      inputMode="numeric"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="••••"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl border border-stone-300 text-lg tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-forest-600"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Stay signed in toggle */}
            <button
              type="button"
              onClick={() => setStaySignedIn((v) => !v)}
              className="w-full flex items-center gap-2.5 py-1 text-left"
            >
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                  staySignedIn
                    ? "bg-forest-600 border-forest-600 text-white"
                    : "border-stone-300 bg-white"
                }`}
              >
                {staySignedIn && <Check className="w-3.5 h-3.5" />}
              </span>
              <span className="text-xs font-medium text-stone-700">
                Stay signed in on this device
              </span>
            </button>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !pin.trim()}
              className="w-full min-h-[48px] rounded-2xl bg-navy-700 hover:bg-navy-800 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition"
            >
              {submitting
                ? "Unlocking..."
                : isFirstSetup
                ? "Save PIN & Continue"
                : "Unlock YurkFinance"}
            </button>
          </form>
        )}
      </div>

      {/* YurkWorks Footer */}
      <footer className="pt-8 flex items-center justify-center gap-1.5 text-xs text-stone-400">
        <span>Built by</span>
        <img
          src="/yurkworks-icon.png"
          alt="YurkWorks"
          className="w-4 h-4 object-contain rounded-sm"
        />
        <span className="font-semibold text-navy-700/80">YurkWorks</span>
      </footer>
    </div>
  );
}
