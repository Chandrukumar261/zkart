"use client";

import { useState } from "react";
import { CheckCircle2, Copy, CreditCard, KeyRound, ShieldCheck, Zap } from "lucide-react";
import type { PublicRazorpaySettings } from "@zkart/core/payment-gateway";

export function RazorpaySettingsClient({
  initialSettings,
  canWrite,
}: {
  initialSettings: PublicRazorpaySettings & { webhookUrl: string };
  canWrite: boolean;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [mode, setMode] = useState<"test" | "live">(initialSettings.mode);
  const [keyId, setKeyId] = useState(initialSettings.keyId);
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [merchantName, setMerchantName] = useState(initialSettings.merchantName);
  const [themeColor, setThemeColor] = useState(initialSettings.themeColor);
  const [enableCard, setEnableCard] = useState(initialSettings.enableCard);
  const [enableUpi, setEnableUpi] = useState(initialSettings.enableUpi);
  const [enableCod, setEnableCod] = useState(initialSettings.enableCod);

  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/payment-gateway", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          mode,
          keyId: keyId.trim(),
          ...(keySecret.trim() ? { keySecret: keySecret.trim() } : {}),
          ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}),
          merchantName: merchantName.trim() || "Zkart",
          themeColor,
          enableCard,
          enableUpi,
          enableCod,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: PublicRazorpaySettings & { webhookUrl: string };
      };
      if (!res.ok) {
        setFeedback({ ok: false, message: data.error ?? "Failed to update Razorpay settings." });
        return;
      }
      if (data.settings) {
        setSettings(data.settings);
        setMode(data.settings.mode);
        setKeyId(data.settings.keyId);
      }
      setKeySecret("");
      setWebhookSecret("");
      setFeedback({
        ok: true,
        message: "Saved Razorpay gateway API settings to Cloud Firestore.",
      });
    } catch {
      setFeedback({ ok: false, message: "Network error while saving settings." });
    } finally {
      setBusy(false);
    }
  };

  const handleTestApi = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/payment-gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyId: keyId.trim() || undefined,
          keySecret: keySecret.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      setFeedback({
        ok: Boolean(res.ok && data.ok),
        message: data.message ?? data.error ?? "Unable to reach Razorpay API.",
      });
    } catch {
      setFeedback({ ok: false, message: "Network error testing Razorpay API." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-carbon)]">
            <CreditCard className="h-5 w-5 text-[var(--accent-cobalt)]" />
            Razorpay Gateway API Configuration
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-slate)]">
            Configure Razorpay API credentials (`rzp_test_` / `rzp_live_`), webhook secret, and allowed checkout methods via API.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            settings.configured
              ? "bg-[var(--status-success)]/15 text-[var(--status-success)]"
              : "bg-[var(--accent-cobalt)]/10 text-[var(--accent-cobalt)]"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {settings.configured
            ? `Razorpay ${settings.mode.toUpperCase()} API Connected`
            : "Sandbox Fallback (Add Keys Below)"}
        </span>
      </div>

      {feedback && (
        <div
          className={`mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
            feedback.ok
              ? "border-[var(--status-success)]/30 bg-[var(--status-success)]/10 text-[var(--ink-carbon)]"
              : "border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <form onSubmit={handleSave} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[var(--ink-carbon)]">
              Razorpay Key ID
            </span>
            <input
              disabled={!canWrite}
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              placeholder="rzp_live_xxxxxxxxxxxx or rzp_test_xxxxxxxxxxxx"
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[var(--ink-carbon)]">
              Razorpay Key Secret{" "}
              {settings.hasKeySecret && (
                <span className="font-mono text-[10px] text-[var(--status-success)]">
                  (Saved: {settings.maskedKeySecret})
                </span>
              )}
            </span>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-slate)]" />
              <input
                type="password"
                disabled={!canWrite}
                value={keySecret}
                onChange={(e) => setKeySecret(e.target.value)}
                placeholder={
                  settings.hasKeySecret
                    ? "Leave blank to keep existing Key Secret"
                    : "Paste Razorpay Key Secret"
                }
                className="w-full rounded-md border border-[var(--border-hairline)] bg-white py-2 pl-9 pr-3 font-mono text-xs"
              />
            </div>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[var(--ink-carbon)]">
              Razorpay Webhook Secret{" "}
              {settings.hasWebhookSecret && (
                <span className="text-[10px] text-[var(--status-success)]">(Saved)</span>
              )}
            </span>
            <input
              type="password"
              disabled={!canWrite}
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder={
                settings.hasWebhookSecret
                  ? "Leave blank to keep existing webhook secret"
                  : "Paste Razorpay Webhook Secret"
              }
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-xs"
            />
          </label>

          <div className="space-y-1 text-xs">
            <span className="font-semibold text-[var(--ink-carbon)]">
              Webhook Endpoint URL (Add in Razorpay Dashboard)
            </span>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={settings.webhookUrl}
                className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 px-3 py-2 font-mono text-xs text-[var(--ink-slate)]"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(settings.webhookUrl);
                  setCopiedWebhook(true);
                  window.setTimeout(() => setCopiedWebhook(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-medium hover:bg-[var(--surface-stone)]"
              >
                {copiedWebhook ? <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 sm:grid-cols-3">
          <label className="block space-y-1 text-xs">
            <span className="font-medium">Gateway Mode</span>
            <select
              disabled={!canWrite}
              value={mode}
              onChange={(e) => setMode(e.target.value as "test" | "live")}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs"
            >
              <option value="test">Test / Sandbox Mode</option>
              <option value="live">Live Production Mode</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Checkout Business Name</span>
            <input
              disabled={!canWrite}
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Checkout Modal Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!canWrite}
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded border border-[var(--border-hairline)] bg-white p-0.5"
              />
              <input
                disabled={!canWrite}
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="flex-1 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-xs"
              />
            </div>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-5 rounded-lg border border-[var(--border-hairline)] bg-white px-4 py-3 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-[var(--ink-carbon)]">
            <input
              type="checkbox"
              disabled={!canWrite}
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Razorpay Gateway Enabled
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              disabled={!canWrite}
              checked={enableCard}
              onChange={(e) => setEnableCard(e.target.checked)}
            />
            Accept Cards (Visa/MC/RuPay)
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              disabled={!canWrite}
              checked={enableUpi}
              onChange={(e) => setEnableUpi(e.target.checked)}
            />
            Accept UPI (GPay/PhonePe/Paytm)
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              disabled={!canWrite}
              checked={enableCod}
              onChange={(e) => setEnableCod(e.target.checked)}
            />
            Accept Cash on Delivery (COD)
          </label>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestApi}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)] disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
              {testing ? "Testing Razorpay API…" : "Test Razorpay API Connection"}
            </button>

            <button
              type="submit"
              disabled={busy}
              className="bg-brand-gradient rounded-md px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {busy ? "Saving Settings…" : "Save Razorpay Settings"}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
