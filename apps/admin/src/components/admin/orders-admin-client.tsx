"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Plus, Search, Trash2, X } from "lucide-react";

export interface AdminOrderView {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  currency: string;
  status: string;
  totalUsdCents: number;
  displayTotalFormatted: string;
  carrier: string;
  trackingNumber: string;
  paymentProvider: string;
}

export interface AdminReturnView {
  id: string;
  rmaNumber: string;
  orderNumber: string;
  customerEmail: string;
  reason: string;
  resolution: string;
  status: string;
}

export interface LedgerView {
  id: string;
  orderId: string;
  entryType: string;
  account: string;
  amountUsdCents: number;
  currency: string;
  reference: string;
}

const STATUS_OPTIONS = ["paid", "packed", "customs_cleared", "delivered", "refunded"];
const RMA_STATUS_OPTIONS = ["label_issued", "approved", "inspected", "refunded", "rejected"];

export function OrdersAdminClient({
  initialOrders,
  initialReturns,
  ledgerEntries,
  canWrite,
  canReadLedger,
}: {
  initialOrders: AdminOrderView[];
  initialReturns: AdminReturnView[];
  ledgerEntries: LedgerView[];
  canWrite: boolean;
  canReadLedger: boolean;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [returns, setReturns] = useState(initialReturns);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("customs_cleared");
  const [busy, setBusy] = useState(false);

  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCountry, setNewCountry] = useState("United States");
  const [newCity, setNewCity] = useState("New York");
  const [newLine1, setNewLine1] = useState("350 Fifth Ave");
  const [newPostal, setNewPostal] = useState("10118");
  const [newItemTitle, setNewItemTitle] = useState("Aether Studio Reference Headphones");
  const [newItemSku, setNewItemSku] = useState("ZKT-AUD-001");
  const [newTotalUsd, setNewTotalUsd] = useState("389.00");

  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState<AdminOrderView | null>(null);
  const [confirmDeleteRma, setConfirmDeleteRma] = useState<AdminReturnView | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (statusFilter !== "All" && o.status !== statusFilter) return false;
        if (
          q &&
          !o.orderNumber.toLowerCase().includes(q) &&
          !o.customerName.toLowerCase().includes(q) &&
          !o.trackingNumber.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortDir === "asc"
          ? a.totalUsdCents - b.totalUsdCents
          : b.totalUsdCents - a.totalUsdCents,
      );
  }, [orders, search, statusFilter, sortDir]);

  const updateOrderStatus = async (ids: string[], nextStatus: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, status: nextStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            ids.includes(o.id) ? { ...o, status: nextStatus } : o,
          ),
        );
        setSelectedIds([]);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: newName,
          customerEmail: newEmail,
          country: newCountry,
          city: newCity,
          line1: newLine1,
          postalCode: newPostal,
          totalUsdCents: Math.round(Number(newTotalUsd) * 100),
          itemTitle: newItemTitle,
          itemSku: newItemSku,
          quantity: 1,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as AdminOrderView;
        setOrders((prev) => [created, ...prev]);
        setShowCreateOrder(false);
        setNewName("");
        setNewEmail("");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrder = async (order: AdminOrderView) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [order.id] }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== order.id));
        setConfirmDeleteOrder(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateRma = async (id: string, status: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/returns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setReturns((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status } : r)),
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRma = async (rma: AdminReturnView) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/returns", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rma.id }),
      });
      if (res.ok) {
        setReturns((prev) => prev.filter((r) => r.id !== rma.id));
        setConfirmDeleteRma(null);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-slate)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, customer, or tracking ID"
            className="w-full rounded-md border border-[var(--border-hairline)] py-2 pl-9 pr-3 text-xs"
          />
        </div>

        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs"
        >
          <option value="All">Status: All</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st.replace("_", " ")}
            </option>
          ))}
        </select>

        {(search || statusFilter !== "All") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("All");
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-cobalt)] hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const rows = [
              ["Order Number", "Customer", "Email", "PSP", "Total", "Status", "Tracking"].join(","),
              ...filtered.map((o) =>
                [
                  o.orderNumber,
                  `"${o.customerName.replace(/"/g, '""')}"`,
                  o.customerEmail,
                  o.paymentProvider,
                  `"${o.displayTotalFormatted}"`,
                  o.status,
                  o.trackingNumber,
                ].join(","),
              ),
            ].join("\n");
            const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "zkart-orders.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-stone)]"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>

        {canWrite && (
          <button
            type="button"
            onClick={() => setShowCreateOrder((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-cobalt)] px-3.5 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New manual order
          </button>
        )}
      </div>

      {showCreateOrder && canWrite && (
        <form
          onSubmit={handleCreateOrder}
          className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-white p-5"
        >
          <h2 className="font-display text-base font-bold">
            Create Manual B2B / Phone Order
          </h2>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <input
              required
              placeholder="Customer name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              type="email"
              placeholder="Customer email *"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder="Total USD *"
              value={newTotalUsd}
              onChange={(e) => setNewTotalUsd(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2 font-mono"
            />
            <input
              required
              placeholder="Item title *"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2 sm:col-span-2"
            />
            <input
              required
              placeholder="SKU *"
              value={newItemSku}
              onChange={(e) => setNewItemSku(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2 font-mono"
            />
            <input
              required
              placeholder="Street *"
              value={newLine1}
              onChange={(e) => setNewLine1(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              placeholder="City *"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              placeholder="Country *"
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              placeholder="Postal Code *"
              value={newPostal}
              onChange={(e) => setNewPostal(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateOrder(false)}
              className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded bg-[var(--accent-cobalt)] px-4 py-2 text-xs font-medium text-white"
            >
              Create order
            </button>
          </div>
        </form>
      )}

      {selectedIds.length > 0 && canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/5 px-4 py-3 text-xs">
          <span className="font-semibold">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="rounded border border-[var(--border-hairline)] bg-white px-2.5 py-1.5"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st.replace("_", " ")}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => updateOrderStatus(selectedIds, bulkStatus)}
              className="rounded bg-[var(--accent-cobalt)] px-3 py-1.5 font-medium text-white"
            >
              Apply bulk status
            </button>
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
              <tr>
                <th className="w-10 px-3 py-2.5 text-left">
                  <input
                    type="checkbox"
                    aria-label="Select all orders"
                    checked={
                      filtered.length > 0 &&
                      filtered.every((o) => selectedIds.includes(o.id))
                    }
                    onChange={() => {
                      if (filtered.every((o) => selectedIds.includes(o.id))) {
                        setSelectedIds([]);
                      } else {
                        setSelectedIds(filtered.map((o) => o.id));
                      }
                    }}
                  />
                </th>
                <th className="px-3 py-2.5 text-left">Order</th>
                <th className="px-3 py-2.5 text-left">Customer</th>
                <th className="px-3 py-2.5 text-left">PSP</th>
                <th className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
                    }
                    className="inline-flex items-center gap-1 font-semibold"
                  >
                    Total
                    {sortDir === "asc" ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-2.5 text-left">Tracking</th>
                <th className="px-3 py-2.5 text-right">Fulfillment / Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((ord, idx) => (
                <tr
                  key={ord.id}
                  className={
                    idx % 2 === 1 ? "bg-[var(--surface-stone)]/25" : "bg-white"
                  }
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${ord.orderNumber}`}
                      checked={selectedIds.includes(ord.id)}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(ord.id)
                            ? prev.filter((id) => id !== ord.id)
                            : [...prev, ord.id],
                        )
                      }
                    />
                  </td>
                  <td className="px-3 py-2.5 font-mono font-semibold">
                    {ord.orderNumber}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium">{ord.customerName}</p>
                    <p className="text-[var(--ink-slate)]">{ord.customerEmail}</p>
                  </td>
                  <td className="px-3 py-2.5 font-mono uppercase">
                    {ord.paymentProvider}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                    {ord.displayTotalFormatted}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--ink-slate)]">
                    {ord.trackingNumber}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {canWrite ? (
                        <select
                          disabled={busy}
                          value={ord.status}
                          onChange={(e) =>
                            updateOrderStatus([ord.id], e.target.value)
                          }
                          className="rounded border border-[var(--border-hairline)] bg-white px-2 py-1 font-medium"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded bg-[var(--surface-stone)] px-2 py-1 capitalize">
                          {ord.status.replace("_", " ")}
                        </span>
                      )}

                      <button
          type="button"
          onClick={() => {
            const rows = [
              ["Order Number", "Customer", "Email", "PSP", "Total", "Status", "Tracking"].join(","),
              ...filtered.map((o) =>
                [
                  o.orderNumber,
                  `"${o.customerName.replace(/"/g, '""')}"`,
                  o.customerEmail,
                  o.paymentProvider,
                  `"${o.displayTotalFormatted}"`,
                  o.status,
                  o.trackingNumber,
                ].join(","),
              ),
            ].join("\n");
            const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "zkart-orders.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-stone)]"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>

        {canWrite && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOrder(ord)}
                          title={`Delete ${ord.orderNumber}`}
                          className="rounded border border-[var(--border-hairline)] p-1.5 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--border-hairline)] bg-white p-5">
        <h2 className="font-display text-lg font-semibold">
          RMA Returns Management ({returns.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
              <tr>
                <th className="py-2 pr-4 text-left">RMA</th>
                <th className="py-2 pr-4 text-left">Order</th>
                <th className="py-2 pr-4 text-left">Reason & Resolution</th>
                <th className="py-2 text-right">Status / Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {returns.map((rma) => (
                <tr key={rma.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold">
                    {rma.rmaNumber}
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{rma.orderNumber}</td>
                  <td className="py-2.5 pr-4">
                    <p className="font-medium">{rma.reason}</p>
                    <p className="text-[var(--ink-slate)]">{rma.resolution}</p>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {canWrite ? (
                        <select
                          disabled={busy}
                          value={rma.status}
                          onChange={(e) => handleUpdateRma(rma.id, e.target.value)}
                          className="rounded border border-[var(--border-hairline)] bg-white px-2 py-1"
                        >
                          {RMA_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="capitalize">{rma.status}</span>
                      )}
                      <button
          type="button"
          onClick={() => {
            const rows = [
              ["Order Number", "Customer", "Email", "PSP", "Total", "Status", "Tracking"].join(","),
              ...filtered.map((o) =>
                [
                  o.orderNumber,
                  `"${o.customerName.replace(/"/g, '""')}"`,
                  o.customerEmail,
                  o.paymentProvider,
                  `"${o.displayTotalFormatted}"`,
                  o.status,
                  o.trackingNumber,
                ].join(","),
              ),
            ].join("\n");
            const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "zkart-orders.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-stone)]"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>

        {canWrite && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRma(rma)}
                          className="rounded border border-[var(--border-hairline)] p-1.5 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                          title={`Delete ${rma.rmaNumber}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canReadLedger && (
        <section className="rounded-lg border border-[var(--border-hairline)] bg-white p-5">
          <h2 className="font-display text-lg font-semibold">
            Double-Entry Payment Ledger ({ledgerEntries.length} rows)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
                <tr>
                  <th className="py-2 pr-4 text-left">Type</th>
                  <th className="py-2 pr-4 text-left">Account</th>
                  <th className="py-2 pr-4 text-right">USD Base</th>
                  <th className="py-2 pr-4 text-left">Currency</th>
                  <th className="py-2 text-left">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {ledgerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2 pr-4 font-mono font-semibold uppercase">
                      {entry.entryType}
                    </td>
                    <td className="py-2 pr-4 font-mono text-[11px]">
                      {entry.account}
                    </td>
                    <td className="py-2 pr-4 text-right font-mono tabular-nums">
                      ${(entry.amountUsdCents / 100).toFixed(2)}
                    </td>
                    <td className="py-2 pr-4 font-mono">{entry.currency}</td>
                    <td className="py-2 font-mono text-[var(--ink-slate)]">
                      {entry.reference}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {confirmDeleteOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Delete order &lsquo;{confirmDeleteOrder.orderNumber}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              This will permanently remove order {confirmDeleteOrder.orderNumber} and its associated double-entry ledger entries.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDeleteOrder(confirmDeleteOrder)}
                className="rounded bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
              >
                Delete order
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteRma && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Delete RMA &lsquo;{confirmDeleteRma.rmaNumber}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              This removes the return authorization for order {confirmDeleteRma.orderNumber}.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRma(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Keep RMA
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDeleteRma(confirmDeleteRma)}
                className="rounded bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
              >
                Delete RMA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
