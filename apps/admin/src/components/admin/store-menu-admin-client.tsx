"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Menu,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type { CategoryDTO, StoreMenuItemDTO } from "@zkart/core/catalog-types";

const MENU_PRESETS = [
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "Men's", href: "/collections/mens" },
  { label: "Women's", href: "/collections/womens" },
  { label: "Collections", href: "/collections" },
  { label: "Catalog", href: "/catalog" },
  { label: "Portal", href: "/account" },
];

export function StoreMenuAdminClient({
  initialItems,
  categories,
  canWrite,
}: {
  initialItems: StoreMenuItemDTO[];
  categories: CategoryDTO[];
  canWrite: boolean;
}) {
  const [items, setItems] = useState(initialItems);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<StoreMenuItemDTO | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editHref, setEditHref] = useState("");
  const [editVisible, setEditVisible] = useState(true);
  const [editNewTab, setEditNewTab] = useState(false);

  const visiblePreview = items.filter((item) => item.isVisible);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !href.trim()) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim(),
          href: href.trim(),
          isVisible,
          openInNewTab,
        }),
      });
      const data = (await res.json()) as StoreMenuItemDTO & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to add menu item.");
        return;
      }
      setItems((prev) => [...prev, data]);
      setLabel("");
      setHref("");
      setFeedback(`Added '${data.label}' to the Customer Portal menu bar.`);
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setItems(copy);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: copy.map((i) => i.id) }),
      });
      if (res.ok) {
        setFeedback("Updated Customer Portal menu order.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleVisible = async (item: StoreMenuItemDTO) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isVisible: !item.isVisible }),
      });
      if (res.ok) {
        const updated = (await res.json()) as StoreMenuItemDTO;
        setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
        setFeedback(
          updated.isVisible
            ? `Shown '${updated.label}' in storefront menu.`
            : `Hidden '${updated.label}' from storefront menu.`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          label: editLabel.trim(),
          href: editHref.trim(),
          isVisible: editVisible,
          openInNewTab: editNewTab,
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as StoreMenuItemDTO;
        setItems((prev) => prev.map((i) => (i.id === editing.id ? updated : i)));
        setEditing(null);
        setFeedback(`Updated '${updated.label}'.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: StoreMenuItemDTO) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [item.id] }),
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        setFeedback(`Removed '${item.label}' from Customer Portal menu bar.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefaults = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items: StoreMenuItemDTO[] };
        setItems(data.items);
        setFeedback("Restored default Customer Portal menu bar items.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-slate)]">
              Live Customer Portal Header Preview
            </p>
            <p className="text-xs text-[var(--ink-slate)]">
              Changes made below sync directly to the top navigation bar at zkarts.in.
            </p>
          </div>
          {canWrite && (
            <button
              type="button"
              disabled={busy}
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-stone)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Defaults
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/40 px-5 py-3">
          <span className="font-display text-base font-bold text-[var(--accent-cobalt)]">
            Zkart
          </span>
          <div className="flex flex-wrap items-center gap-5">
            {visiblePreview.length === 0 ? (
              <span className="text-xs italic text-[var(--ink-slate)]">
                No visible menu links (all removed or hidden)
              </span>
            ) : (
              visiblePreview.map((item) => (
                <span
                  key={item.id}
                  className="text-xs font-bold tracking-wide text-[var(--ink-carbon)]"
                  title={item.href}
                >
                  {item.label}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 px-4 py-2.5 text-xs font-medium text-[var(--ink-carbon)]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-4 py-2.5 text-xs font-medium text-[var(--status-danger)]">
          {error}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-sm"
        >
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[var(--ink-carbon)]">
              <Menu className="h-4 w-4 text-[var(--accent-cobalt)]" />
              Add Menu Bar Item
            </h2>
            <p className="text-xs text-[var(--ink-slate)]">
              Pick a quick preset, choose one of your Categories, or enter any custom label and destination path.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-medium text-[var(--ink-slate)]">Quick presets:</span>
            {MENU_PRESETS.map((p) => (
              <button
                key={p.href}
                type="button"
                onClick={() => {
                  setLabel(p.label);
                  setHref(p.href);
                }}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-stone)] px-2.5 py-1 font-medium hover:border-[var(--accent-cobalt)]"
              >
                + {p.label}
              </button>
            ))}
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setLabel(cat.name);
                  setHref(`/catalog?category=${encodeURIComponent(cat.name)}`);
                }}
                className="rounded-full border border-[var(--accent-cobalt)]/30 bg-[var(--accent-cobalt)]/10 px-2.5 py-1 font-medium text-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt)]/20"
              >
                + Category: {cat.name}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <label className="block space-y-1 text-xs sm:col-span-4">
              <span className="font-medium">Menu Label *</span>
              <input
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Men's, New Arrivals, Sale"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs sm:col-span-5">
              <span className="font-medium">Link Path or URL *</span>
              <input
                required
                value={href}
                onChange={(e) => setHref(e.target.value)}
                placeholder="/collections/mens or /catalog?category=Audio"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="flex flex-col justify-end gap-2 text-xs sm:col-span-3">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                />
                Visible on storefront
              </label>
              <label className="inline-flex items-center gap-2 text-[var(--ink-slate)]">
                <input
                  type="checkbox"
                  checked={openInNewTab}
                  onChange={(e) => setOpenInNewTab(e.target.checked)}
                />
                Open in new tab
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy || !label.trim() || !href.trim()}
              className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Menu Link
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white">
        {items.length === 0 ? (
          <div className="p-10 text-center text-xs">
            <p className="font-semibold text-[var(--ink-carbon)]">
              Menu bar is currently empty
            </p>
            <p className="mt-1 text-[var(--ink-slate)]">
              Add links above or click Restore Defaults to bring back New Arrivals, Men&apos;s, Women&apos;s, Collections, and Catalog.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Order</th>
                  <th className="px-4 py-3 text-left font-semibold">Label</th>
                  <th className="px-4 py-3 text-left font-semibold">Destination Link</th>
                  <th className="px-4 py-3 text-left font-semibold">Visibility</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-[var(--surface-stone)]/25">
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canWrite || busy || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={`Move ${item.label} up`}
                          className="rounded border border-[var(--border-hairline)] p-1 hover:bg-[var(--surface-stone)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite || busy || idx === items.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={`Move ${item.label} down`}
                          className="rounded border border-[var(--border-hairline)] p-1 hover:bg-[var(--surface-stone)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[var(--ink-carbon)]">
                      {item.label}
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--ink-slate)]">
                      {item.href}
                      {item.openInNewTab && " ↗"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={!canWrite || busy}
                        onClick={() => handleToggleVisible(item)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.isVisible
                            ? "bg-[var(--status-success)]/15 text-[var(--status-success)]"
                            : "bg-[var(--surface-stone)] text-[var(--ink-slate)]"
                        }`}
                      >
                        {item.isVisible ? (
                          <>
                            <Eye className="h-3 w-3" />
                            Shown
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Hidden
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canWrite && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setEditLabel(item.label);
                              setEditHref(item.href);
                              setEditVisible(item.isVisible);
                              setEditNewTab(item.openInNewTab);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2.5 py-1 font-medium hover:bg-[var(--surface-stone)]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(item)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--status-danger)]/40 px-2.5 py-1 font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleEditSave}
            className="w-full max-w-md space-y-4 rounded-xl border border-[var(--border-hairline)] bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-3">
              <h3 className="font-display text-lg font-bold">Edit Menu Link</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[var(--ink-slate)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Label</span>
              <input
                required
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Href / URL</span>
              <input
                required
                value={editHref}
                onChange={(e) => setEditHref(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="flex gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={editVisible}
                  onChange={(e) => setEditVisible(e.target.checked)}
                />
                Visible
              </label>
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={editNewTab}
                  onChange={(e) => setEditNewTab(e.target.checked)}
                />
                Open in new tab
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="bg-brand-gradient rounded-md px-5 py-2 text-xs font-semibold text-white"
              >
                Save Link
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
