"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Check, Copy, RotateCcw, Trash2 } from "lucide-react";
import type {
  CategoryDTO,
  ProductAudience,
  ProductDTO,
} from "@zkart/core/catalog-types";
import { Product3DViewer } from "@zkart/core/three-viewer";
import {
  ImageUploadField,
  StockHubInput,
  TagUploadField,
} from "@/components/admin/product-media-tags-fields";

export function ProductDetailAdmin({
  product: initialProduct,
  categories = [],
  canWrite,
  canArchive,
  justCreated,
}: {
  product: ProductDTO;
  categories?: CategoryDTO[];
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
  const [audience, setAudience] = useState<ProductAudience>(
    initialProduct.audience ?? "unisex",
  );
  const [isNewArrival, setIsNewArrival] = useState(
    Boolean(initialProduct.isNewArrival),
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(initialProduct.isFeatured));
  const [hsCode, setHsCode] = useState(initialProduct.hsCode);
  const [originCountry, setOriginCountry] = useState(initialProduct.originCountry);
  const [weightGrams, setWeightGrams] = useState(String(initialProduct.weightGrams));
  const [priceUsd, setPriceUsd] = useState((initialProduct.priceUsdCents / 100).toFixed(2));
  const [compareAtUsd, setCompareAtUsd] = useState(
    initialProduct.compareAtUsdCents
      ? (initialProduct.compareAtUsdCents / 100).toFixed(2)
      : "",
  );
  const [images, setImages] = useState<string[]>(initialProduct.images ?? []);
  const [tags, setTags] = useState<string[]>(initialProduct.tags ?? []);
  const [stockByHub, setStockByHub] = useState<Record<string, number>>(
    initialProduct.stockByHub ?? {},
  );
  const [copiedId, setCopiedId] = useState(false);

  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(
    justCreated ? `Product '${initialProduct.title}' created successfully.` : null,
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmSkuInput, setConfirmSkuInput] = useState("");

  const nextCompareAtCents = compareAtUsd.trim()
    ? Math.round(Number(compareAtUsd) * 100)
    : null;

  const changedCount = [
    title !== product.title,
    subtitle !== product.subtitle,
    description !== product.description,
    category !== product.category,
    audience !== (product.audience ?? "unisex"),
    isNewArrival !== Boolean(product.isNewArrival),
    isFeatured !== Boolean(product.isFeatured),
    hsCode !== product.hsCode,
    originCountry !== product.originCountry,
    Number(weightGrams) !== product.weightGrams,
    Math.round(Number(priceUsd) * 100) !== product.priceUsdCents,
    nextCompareAtCents !== (product.compareAtUsdCents ?? null),
    JSON.stringify(images) !== JSON.stringify(product.images ?? []),
    JSON.stringify(tags) !== JSON.stringify(product.tags ?? []),
    JSON.stringify(stockByHub) !== JSON.stringify(product.stockByHub ?? {}),
  ].filter(Boolean).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changedCount === 0) return;
    setBusy(true);
    try {
      const priceUsdCents = Math.round(Number(priceUsd) * 100);
      const nextWeight = Math.max(1, Math.round(Number(weightGrams)));
      const compareAtUsdCents =
        nextCompareAtCents && nextCompareAtCents > priceUsdCents
          ? nextCompareAtCents
          : null;

      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: [product.id],
          title,
          subtitle,
          description,
          category,
          audience,
          isNewArrival,
          isFeatured,
          hsCode,
          originCountry,
          weightGrams: nextWeight,
          priceUsdCents,
          compareAtUsdCents,
          images,
          tags,
          stockByHub,
        }),
      });
      if (res.ok) {
        setProduct((prev) => ({
          ...prev,
          title,
          subtitle,
          description,
          category,
          audience,
          isNewArrival,
          isFeatured,
          hsCode,
          originCountry,
          weightGrams: nextWeight,
          priceUsdCents,
          compareAtUsdCents,
          images,
          tags,
          stockByHub,
          updatedAt: new Date().toISOString(),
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
          audience: product.audience ?? "unisex",
          isNewArrival: Boolean(product.isNewArrival),
          isFeatured: Boolean(product.isFeatured),
          hsCode: product.hsCode,
          originCountry: product.originCountry,
          weightGrams: product.weightGrams,
          priceUsdCents: product.priceUsdCents,
          compareAtUsdCents: product.compareAtUsdCents ?? null,
          images: product.images ?? [],
          tags: product.tags ?? [],
          stockByHub: product.stockByHub ?? {},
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

  const totalUnits = Object.values(stockByHub).reduce((s, n) => s + (n || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--ink-slate)]">
          <Link href="/" className="hover:text-[var(--ink-carbon)]">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-[var(--ink-carbon)]">
            Products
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
        <div className="space-y-4 lg:col-span-4">
          {images[0] && (
            <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[0]}
                alt={product.title}
                className="h-60 w-full rounded-lg object-cover"
              />
              {images.length > 1 && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {images.slice(1, 5).map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={img}
                      alt={`${product.title} ${i + 2}`}
                      className="h-14 w-full rounded border border-[var(--border-hairline)] object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <Product3DViewer
            title={product.title}
            threeD={product.threeD}
            selectedFinish={product.threeD.finishes[0]}
            compact
          />

          <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4 text-xs">
            <p className="font-semibold text-[var(--ink-carbon)]">
              Record Summary
            </p>
            <dl className="mt-2 space-y-1.5 text-[var(--ink-slate)]">
              <div className="flex justify-between">
                <dt>Status</dt>
                <dd className="font-semibold text-[var(--ink-carbon)]">
                  {product.isArchived ? "Archived" : "Active"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Total Stock</dt>
                <dd className="font-mono font-semibold text-[var(--ink-carbon)]">
                  {totalUnits} units
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Photos / Tags</dt>
                <dd className="font-mono">
                  {images.length} img · {tags.length} tags
                </dd>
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
          className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-white p-6 lg:col-span-8"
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

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Title</span>
              <input
                disabled={!canWrite}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium">Subtitle</span>
              <input
                disabled={!canWrite}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>

            <div className="space-y-1 text-xs">
              <span className="font-medium">Category</span>
              <input
                disabled={!canWrite}
                list="detail-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
              <datalist id="detail-categories">
                {categories.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium">Collection / Audience</span>
              <select
                disabled={!canWrite}
                value={audience}
                onChange={(e) => setAudience(e.target.value as ProductAudience)}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
              >
                <option value="unisex">Unisex / General</option>
                <option value="mens">Men&apos;s Collection</option>
                <option value="womens">Women&apos;s Collection</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
              />
              New Arrival badge
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                disabled={!canWrite}
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on Storefront Home
            </label>
          </div>

          <div className="grid gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Selling Price (USD)</span>
              <input
                disabled={!canWrite}
                type="number"
                step="0.01"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">MRP / Compare-at Price (USD)</span>
              <input
                disabled={!canWrite}
                type="number"
                step="0.01"
                value={compareAtUsd}
                onChange={(e) => setCompareAtUsd(e.target.value)}
                placeholder="Optional strikethrough MRP"
                className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
          </div>

          <StockHubInput
            stockByHub={stockByHub}
            onChange={setStockByHub}
            disabled={!canWrite}
          />

          <ImageUploadField
            images={images}
            onChange={setImages}
            disabled={!canWrite}
          />

          <TagUploadField tags={tags} onChange={setTags} disabled={!canWrite} />

          <div className="grid gap-3 sm:grid-cols-2">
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
                  setAudience(product.audience ?? "unisex");
                  setIsNewArrival(Boolean(product.isNewArrival));
                  setIsFeatured(Boolean(product.isFeatured));
                  setHsCode(product.hsCode);
                  setOriginCountry(product.originCountry);
                  setWeightGrams(String(product.weightGrams));
                  setPriceUsd((product.priceUsdCents / 100).toFixed(2));
                  setCompareAtUsd(
                    product.compareAtUsdCents
                      ? (product.compareAtUsdCents / 100).toFixed(2)
                      : "",
                  );
                  setImages(product.images ?? []);
                  setTags(product.tags ?? []);
                  setStockByHub(product.stockByHub ?? {});
                }}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium disabled:opacity-40"
              >
                Discard changes
              </button>
              <button
                type="submit"
                disabled={changedCount === 0 || busy}
                className="bg-brand-gradient rounded-md px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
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
            Permanently remove <strong>{product.title}</strong> ({product.sku}) from Cloud Firestore. This action cannot be undone.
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
              Type{" "}
              <code className="font-mono font-bold text-[var(--ink-carbon)]">
                {product.sku}
              </code>{" "}
              to permanently delete this product.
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
