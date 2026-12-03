"use client";

import { useState } from "react";
import { Play, Terminal } from "lucide-react";

interface WebhookRow {
  id: string;
  provider: string;
  eventType: string;
  status: string;
  payloadSummary: string;
}

export function WebhookReplayClient({
  initialWebhooks,
}: {
  initialWebhooks: WebhookRow[];
}) {
  const [webhooks, setWebhooks] = useState(initialWebhooks);
  const [provider, setProvider] = useState<
    "stripe" | "dhl_express" | "clerk" | "razorpay"
  >("stripe");
  const [eventType, setEventType] = useState("payment_intent.succeeded");
  const [payloadSummary, setPayloadSummary] = useState(
    "Simulated global multi-currency settlement test",
  );
  const [busy, setBusy] = useState(false);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/webhooks/replay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, eventType, payloadSummary }),
      });
      if (res.ok) {
        const created = (await res.json()) as WebhookRow;
        setWebhooks((prev) => [created, ...prev]);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Terminal className="h-4 w-4 text-[var(--accent-cobalt)]" />
          Developer Webhook Replay & Event Log ({webhooks.length})
        </h2>
      </div>

      <form
        onSubmit={handleDispatch}
        className="mt-4 grid gap-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-3.5 sm:grid-cols-4 text-xs"
      >
        <select
          aria-label="Webhook provider"
          value={provider}
          onChange={(e) =>
            setProvider(
              e.target.value as "stripe" | "dhl_express" | "clerk" | "razorpay",
            )
          }
          className="rounded border border-[var(--border-hairline)] px-2.5 py-2 font-mono"
        >
          <option value="stripe">stripe</option>
          <option value="dhl_express">dhl_express</option>
          <option value="clerk">clerk</option>
          <option value="razorpay">razorpay</option>
        </select>
        <input
          required
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          placeholder="Event type"
          className="rounded border border-[var(--border-hairline)] px-2.5 py-2 font-mono"
        />
        <input
          required
          value={payloadSummary}
          onChange={(e) => setPayloadSummary(e.target.value)}
          placeholder="Payload summary"
          className="rounded border border-[var(--border-hairline)] px-2.5 py-2"
        />
        <button
          type="submit"
          disabled={busy}
          className="bg-brand-gradient inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 font-semibold text-white"
        >
          <Play className="h-3.5 w-3.5" />
          Dispatch Dev Event
        </button>
      </form>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
            <tr>
              <th className="py-2 pr-4 text-left">Provider</th>
              <th className="py-2 pr-4 text-left">Event</th>
              <th className="py-2 pr-4 text-left">Status</th>
              <th className="py-2 text-left">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {webhooks.map((evt) => (
              <tr key={evt.id}>
                <td className="py-2 pr-4 font-semibold uppercase">
                  {evt.provider}
                </td>
                <td className="py-2 pr-4 font-mono text-[11px]">
                  {evt.eventType}
                </td>
                <td className="py-2 pr-4 text-[var(--status-success)]">
                  {evt.status}
                </td>
                <td className="py-2 text-[var(--ink-slate)]">
                  {evt.payloadSummary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
