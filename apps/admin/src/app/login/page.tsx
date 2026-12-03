"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldAlert, Sparkles } from "lucide-react";
import { ThemeModeSwitcher } from "@zkart/core/theme-mode";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("ops.lead@zkart.global");
  const [passcode, setPasscode] = useState("zkart-admin-2026");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passcode }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to sign in.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErrorMsg("Network error while verifying credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <span className="inline-flex items-center gap-2 font-display text-lg font-bold">
          <span className="bg-brand-gradient flex h-7 w-7 items-center justify-center rounded-md text-xs text-white">
            Z
          </span>
          <span className="text-brand-gradient">Zkart CRM</span>
        </span>
        <ThemeModeSwitcher />
      </div>

      <div className="bg-card-gradient w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-hairline)] shadow-xl">
        <div className="bg-hero-gradient p-6 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-100">
            <Sparkles className="h-3 w-3" />
            Zkart CRM
          </span>
          <h1 className="mt-2 flex items-center gap-2 font-display text-2xl font-bold">
            <Lock className="h-5 w-5 text-indigo-300" />
            Team Sign In
          </h1>
          <p className="mt-1 text-xs text-slate-200">
            Authorized staff accounts only.
          </p>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-carbon)]">
                Staff Email
              </span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-carbon)]">
                Staff Passcode
              </span>
              <input
                required
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
              />
            </label>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-md border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 p-3 text-xs text-[var(--status-danger)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="bg-brand-gradient w-full rounded-md px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? "Verifying staff role…" : "Sign in to Admin Portal"}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stone)]/70 p-3.5 text-xs text-[var(--ink-slate)]">
            <p className="font-semibold text-[var(--ink-carbon)]">
              Local Verification Accounts
            </p>
            <p className="mt-1 font-mono text-[11px]">
              Staff: ops.lead@zkart.global / zkart-admin-2026
            </p>
            <p className="mt-1 font-mono text-[11px]">
              Blocked Customer Test: alex.rivera@zkart.global
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
