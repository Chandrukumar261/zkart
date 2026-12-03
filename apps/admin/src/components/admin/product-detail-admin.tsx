"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Check, Copy, RotateCcw, Trash2 } from "lucide-react";
import type { ProductDTO } from "@zkart/core/catalog-types";
import { Product3DViewer } from "@zkart/core/three-viewer";

export function ProductDetailAdmin({
  product: initialProduct,
  canWrite,
  canArchive,
  justCreated,
}: {
  product: ProductDTO;
  canWrite: boolean;
  canArchive: boolean;
  justCreated?: boolean;
}) {
  const router = useRouter();
  const [product, setProduct] = useState(initialProduct);
  const [title, setTitle] = useState(initialProduct.title);
  const [subtitle, setSubtitle] = useState(initialProduct.subtitle);
  const [description, setDescription] = useState(initialProduct.description);
  const [category, setCategory] = useState(initialProduct.category);
  const [hsCode, setHsCode] = useState(initialProduct.hsCode);
  const [originCountry, setOriginCountry] = useState(initialProduct.originCountry);
  const [weightGrams, setWeightGrams] = useState(String(initialProduct.weightGrams));
  const [priceUsd, setPriceUsd] = useState((initialProduct.priceUsdCents / 100).toFixed(2));
  const [copiedId, setCopiedId] = useState(false);

  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(
    justCreated ? `Product '${initialProduct.title}' created successfully.` : null,
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmSkuInput, setConfirmSkuInput] = useState("");

  const changedCount = [
    title !== product.title,
    subtitle !== product.subtitle,
    description !== product.description,
    category !== product.category,
    hsCode !== product.hsCode,
    originCountry !== product.originCountry,
    Number(weightGrams) !== product.weightGrams,
    Math.round(Number(priceUsd) * 100) !== product.priceUsdCents,
  ].filter(Boolean).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changedCount === 0) return;
    setBusy(true);
    try {
      const priceUsdCents = Math.round(Number(priceUsd) * 100);
      const nextWeight = Math.max(1, Math.round(Number(weightGrams)));
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: [product.id],
          title,
          subtitle,
          description,
          category,
          hsCode,
          originCountry,
          weightGrams: nextWeight,
          priceUsdCents,
        }),
      });
      if (res.ok) {
        setProduct((prev) => ({
          ...prev,
          title,
          subtitle,
          description,
          category,
          hsCode,
          originCountry,
          weightGrams: nextWeight,
          priceUsdCents,
        }));
        setToastMsg(`Saved ${changedCount} field update(s) for ${product.sku}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async () => {
    setBusy(true);
    try {
      const newSku = `${product.sku}-COPY-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${product.title} (Copy)`,
          subtitle: product.subtitle,
          description: product.description,
          sku: newSku,
          category: product.category,
          hsCode: product.hsCode,
          originCountry: product.originCountry,
          weightGrams: product.weightGrams,
          priceUsdCents: product.priceUsdCents,
          archetype: product.threeD.archetype,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as ProductDTO;
        router.push(`/products/${created.id}?created=1`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveToggle = async () => {
    setBusy(true);
    try {
      const nextArchived = !product.isArchived;
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [product.id], isArchived: nextArchived }),
      });
      if (res.ok) {
        setProduct((prev) => ({ ...prev, isArchived: nextArchived }));
        setToastMsg(
          nextArchived
            ? `Archived '${product.title}'.`
            : `Restored '${product.title}' to active catalog.`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (confirmSkuInput.trim().toUpperCase() !== product.sku) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [product.id] }),
      });
      if (res.ok) {
        router.push("/products");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--ink-slate)]">
          <Link href="/" className="hover:text-[var(--ink-carbon)]">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-[var(--ink-carbon)]">
            PIM & 3D Studio
          </Link>
          <span>/</span>
          <span className="font-mono text-[var(--ink-carbon)]">{product.sku}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(product.id);
              setCopiedId(true);
              window.setTimeout(() => setCopiedId(false), 1800);
            }}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 font-mono"
          >
            {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            ID: {product.id.slice(0, 10)}…
          </button>

          {canWrite && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDuplicate}
              className="rounded border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-medium hover:bg-[var(--surface-stone)]"
            >
              Duplicate
            </button>
          )}

          {canArchive && (
            <button
              type="button"
              disabled={busy}
              onClick={handleArchiveToggle}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-medium hover:bg-[var(--surface-stone)]"
            >
              {product.isArchived ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {toastMsg && (
        <div className="rounded-md border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 px-4 py-2.5 text-xs font-medium text-[var(--ink-carbon)]">
          {toastMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Product3DViewer
            title={product.title}
            threeD={product.threeD}
            selectedFinish={product.threeD.finishes[0]}
            compact
          />
          <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-white p-4 text-xs">
            <p className="font-semibold text-[var(--ink-carbon)]">
              Record Metadata
            </p>
            <dl className="mt-2 space-y-1.5 text-[var(--ink-slate)]">
              <div className="flex justify-between">
                <dt>Status</dt>
                <dd className="font-semibold text-[var(--ink-carbon)]">
                  {product.isArchived ? "Archived" : "Active"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>3D Poly Budget</dt>
                <dd className="font-mono">{product.threeD.polyCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Last Modified</dt>
                <dd className="font-mono">
                  {product.updatedAt
                    ? new Date(product.updatedAt).toLocaleString()
                    : "Just now"}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-white p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-display text-lg font-bold">
              Edit Product: {product.title}
            </h2>
            {changedCount > 0 && (
              <span className="rounded bg-[var(--accent-cobalt)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--accent-cobalt)]">
                {changedCount} field(s) changed
              </span>
            )}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Title</span>
            <input
              disabled={!canWrite}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`w-full rounded-md border px-3 py-2 text-sm ${
                title !== product.title
                  ? "border-l-4 border-l-[var(--accent-cobalt)] border-[var(--border-hairline)] bg-blue-50/30"
                  : "border-[var(--border-hairline)]"
              }`}
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Subtitle</span>
            <input
              disabled={!canWrite}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className={`w-full rounded-md border px-3 py-2 text-sm ${
                subtitle !== product.subtitle
                  ? "border-l-4 border-l-[var(--accent-cobalt)] border-[var(--border-hairline)] bg-blue-50/30"
                  : "border-[var(--border-hairline)]"
              }`}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Category</span>
              <input
                disabled={!canWrite}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Base USD Price</span>
              <input
                disabled={!canWrite}
                type="number"
                step="0.01"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Customs HS Code</span>
              <input
                disabled={!canWrite}
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Origin / Weight (g)</span>
              <div className="flex gap-2">
                <input
                  disabled={!canWrite}
                  maxLength={2}
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value.toUpperCase())}
                  className="w-20 rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm uppercase"
                />
                <input
                  disabled={!canWrite}
                  type="number"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="flex-1 rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                />
              </div>
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium">Description</span>
            <textarea
              disabled={!canWrite}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
            />
          </label>

          {canWrite && (
            <div className="flex justify-between border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                disabled={changedCount === 0}
                onClick={() => {
                  setTitle(product.title);
                  setSubtitle(product.subtitle);
                  setDescription(product.description);
                  setCategory(product.category);
                  setHsCode(product.hsCode);
                  setOriginCountry(product.originCountry);
                  setWeightGrams(String(product.weightGrams));
                  setPriceUsd((product.priceUsdCents / 100).toFixed(2));
                }}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium disabled:opacity-40"
              >
                Discard changes
              </button>
              <button
                type="submit"
                disabled={changedCount === 0 || busy}
                className="rounded-md bg-[var(--accent-cobalt)] px-5 py-2 text-xs font-medium text-white disabled:opacity-40"
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          )}
        </form>
      </div>

      {canArchive && (
        <section className="rounded-lg border border-[var(--status-danger)]/40 bg-white p-5">
          <h3 className="font-display text-base font-bold text-[var(--status-danger)]">
            Danger Zone — Permanent Deletion
          </h3>
          <p className="mt-1 text-xs text-[var(--ink-slate)]">
            Permanently remove <strong>{product.title}</strong> ({product.sku}) from the database. This action cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete product permanently
          </button>
        </section>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Delete &lsquo;{product.title}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              This will permanently delete <strong>{product.sku}</strong> and all 3D hotspot/material metadata. Type{" "}
              <code className="font-mono font-bold text-[var(--ink-carbon)]">
                {product.sku}
              </code>{" "}
              to confirm.
            </p>
            <input
              type="text"
              value={confirmSkuInput}
              onChange={(e) => setConfirmSkuInput(e.target.value)}
              placeholder={product.sku}
              className="mt-3 w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm uppercase"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setConfirmSkuInput("");
                }}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Keep product
              </button>
              <button
                type="button"
                disabled={
                  busy || confirmSkuInput.trim().toUpperCase() !== product.sku
                }
                onClick={handlePermanentDelete}
                className="rounded-md bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
              >
                Delete product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
