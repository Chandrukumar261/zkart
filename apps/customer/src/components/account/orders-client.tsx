"use client";

import { useState } from "react";
import { FileText, CheckCircle2, Truck, X } from "lucide-react";

export interface OrderRecordView {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: {
    line1: string;
    city: string;
    postalCode: string;
    country: string;
  };
  locale: string;
  currency: string;
  status: string;
  displayTotalFormatted: string;
  carrier: string;
  trackingNumber: string;
  paymentProvider: string;
  paymentMethod: string;
  createdAt: string;
  items: {
    sku: string;
    title: string;
    finishName: string;
    quantity: number;
    unitPriceUsdCents: number;
  }[];
}

const TIMELINE_STEPS = [
  { key: "paid", label: "Payment Authorized" },
  { key: "packed", label: "Packed at Hub" },
  { key: "customs_cleared", label: "Customs Cleared" },
  { key: "delivered", label: "Delivered" },
];

function stepIndex(status: string): number {
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export function OrdersClient({
  orders,
  placedOrderNumber,
}: {
  orders: OrderRecordView[];
  placedOrderNumber?: string;
}) {
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecordView | null>(null);

  return (
    <div className="space-y-6">
      {placedOrderNumber && (
        <div className="flex items-center gap-3 rounded-md border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 p-4 text-sm text-[var(--ink-carbon)]">
          <CheckCircle2 className="h-5 w-5 text-[var(--status-success)]" />
          <span>
            Order <strong>{placedOrderNumber}</strong> confirmed and recorded on the payment ledger.
          </span>
        </div>
      )}

      {orders.map((ord) => {
        const currentIdx = stepIndex(ord.status);
        return (
          <article
            key={ord.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="tabular-nums font-display text-lg font-bold">
                  {ord.orderNumber}
                </p>
                <p className="text-xs text-[var(--ink-slate)]">
                  Placed {new Date(ord.createdAt).toLocaleDateString()} ·{" "}
                  {ord.paymentProvider.toUpperCase()} ({ord.paymentMethod})
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-base font-bold">
                  {ord.displayTotalFormatted}
                </span>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(ord)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-stone)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Tax Invoice
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-4">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step.key}
                    className={`rounded border px-3 py-2 text-xs ${
                      done
                        ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/5 font-semibold text-[var(--ink-carbon)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-slate)]"
                    }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-slate)]">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[var(--accent-cobalt)]" />
                <span>
                  {ord.carrier} · Tracking{" "}
                  <strong className="text-[var(--ink-carbon)]">
                    {ord.trackingNumber}
                  </strong>
                </span>
              </div>
              <span>
                Destination: {ord.shippingAddress.city}, {ord.shippingAddress.country}
              </span>
            </div>

            <ul className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs">
              {ord.items.map((item) => (
                <li key={item.sku} className="flex justify-between">
                  <span>
                    {item.title} ({item.finishName}) × {item.quantity}
                  </span>
                  <span className="tabular-nums text-[var(--ink-slate)]">
                    SKU {item.sku}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        );
      })}

      {invoiceOrder && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="font-display text-lg font-bold">
                  Commercial Tax Invoice
                </p>
                <p className="text-xs text-[var(--ink-slate)]">
                  Order {invoiceOrder.orderNumber} · Currency {invoiceOrder.currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="p-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <p>
                <strong>Bill To:</strong> {invoiceOrder.customerName} (
                {invoiceOrder.customerEmail})
              </p>
              <p>
                <strong>Ship To:</strong> {invoiceOrder.shippingAddress.line1},{" "}
                {invoiceOrder.shippingAddress.city},{" "}
                {invoiceOrder.shippingAddress.postalCode},{" "}
                {invoiceOrder.shippingAddress.country}
              </p>
              <p>
                <strong>Total Settled:</strong>{" "}
                <span className="tabular-nums font-bold">
                  {invoiceOrder.displayTotalFormatted}
                </span>
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md bg-[var(--ink-carbon)] px-4 py-2 text-xs font-medium text-[var(--canvas-porcelain)]"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
