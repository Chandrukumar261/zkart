"use client";

import { useState } from "react";

export interface ReturnView {
  id: string;
  rmaNumber: string;
  orderNumber: string;
  reason: string;
  resolution: string;
  status: string;
  createdAt: string;
}

export function ReturnsClient({
  initialReturns,
  orderNumbers,
}: {
  initialReturns: ReturnView[];
  orderNumbers: string[];
}) {
  const [returnsList, setReturnsList] = useState(initialReturns);
  const [orderNumber, setOrderNumber] = useState(
    orderNumbers[0] ?? "ZKT-2026-1041",
  );
  const [reason, setReason] = useState("");
  const [resolution, setResolution] = useState("Exchange for another 3D finish");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, reason, resolution }),
      });
      if (res.ok) {
        const created = (await res.json()) as ReturnView;
        setReturnsList((prev) => [created, ...prev]);
        setReason("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-white p-5"
      >
        <h2 className="font-display text-lg font-semibold">
          Start Self-Service RMA Return
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-medium">Order number</span>
            <select
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
            >
              {orderNumbers.map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-medium">Preferred resolution</span>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
            >
              <option value="Exchange for another 3D finish">
                Exchange for another 3D finish
              </option>
              <option value="Refund to original payment method">
                Refund to original payment method
              </option>
              <option value="Instant Zkart store credit (+5% bonus)">
                Instant Zkart store credit (+5% bonus)
              </option>
            </select>
          </label>

          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="font-medium">Reason for return</span>
            <input
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe fit, finish preference, or transit issue"
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-[var(--accent-cobalt)] px-4 py-2 text-xs font-medium text-white disabled:opacity-60"
        >
          {submitting ? "Generating RMA label…" : "Generate return label"}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">
          Active Return Authorizations
        </h2>
        <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-white">
          {returnsList.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
            >
              <div>
                <p className="font-semibold text-[var(--ink-carbon)]">
                  {item.rmaNumber} · Order {item.orderNumber}
                </p>
                <p className="mt-0.5 text-[var(--ink-slate)]">
                  {item.reason} · {item.resolution}
                </p>
              </div>
              <span className="rounded bg-[var(--surface-stone)] px-2.5 py-1 font-medium capitalize">
                {item.status.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
