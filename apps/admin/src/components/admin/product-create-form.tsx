"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import type {
  CategoryDTO,
  ModelArchetype,
  ProductAudience,
} from "@zkart/core/catalog-types";
import {
  ImageUploadField,
  StockHubInput,
  TagUploadField,
} from "@/components/admin/product-media-tags-fields";

export function ProductCreateForm({
  categories = [],
}: {
  categories?: CategoryDTO[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState(categories[0]?.name ?? "");
  const [audience, setAudience] = useState<ProductAudience>("unisex");
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [priceUsd, setPriceUsd] = useState("49.00");
  const [compareAtUsd, setCompareAtUsd] = useState("");
  const [stockByHub, setStockByHub] = useState<Record<string, number>>({
    "IN-MUM": 25,
    "US-East": 10,
    "EU-Central": 10,
    "APAC-SG": 10,
  });
  const [images, setImages] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);

  const [hsCode, setHsCode] = useState("6205.20.00");
  const [originCountry, setOriginCountry] = useState("IN");
  const [weightGrams, setWeightGrams] = useState("500");
  const [description, setDescription] = useState("");
  const [archetype, setArchetype] = useState<ModelArchetype>("smart-speaker");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sellingNum = Number(priceUsd) || 0;
  const mrpNum = Number(compareAtUsd) || 0;
  const discountPct =
    mrpNum > sellingNum && sellingNum > 0
      ? Math.round(((mrpNum - sellingNum) / mrpNum) * 100)
      : 0;

  const errors = {
    title:
      touched.title && title.trim().length < 2
        ? "Title must be at least 2 characters."
        : null,
    sku:
      touched.sku && sku.trim().length < 3
        ? "SKU must be at least 3 characters (e.g. ZKT-MEN-001)."
        : null,
    category:
      touched.category && category.trim().length < 1
        ? "Enter or select a category."
        : null,
    priceUsd:
      touched.priceUsd && !(Number(priceUsd) > 0)
        ? "Enter a positive price greater than 0."
        : null,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ title: true, sku: true, category: true, priceUsd: true });
    if (
      title.trim().length < 2 ||
      sku.trim().length < 3 ||
      category.trim().length < 1 ||
      !(Number(priceUsd) > 0)
    ) {
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      const compareAtUsdCents =
        mrpNum > sellingNum ? Math.round(mrpNum * 100) : null;

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          description: description.trim() || undefined,
          sku: sku.trim().toUpperCase(),
          category: category.trim(),
          audience,
          isNewArrival,
          isFeatured,
          hsCode: hsCode.trim() || "6205.20.00",
          originCountry: originCountry.trim().toUpperCase() || "IN",
          weightGrams: Math.max(1, Math.round(Number(weightGrams) || 500)),
          priceUsdCents: Math.round(sellingNum * 100),
          compareAtUsdCents,
          images,
          tags,
          stockByHub,
          archetype,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        setServerError(data.error ?? "Unable to create product.");
        return;
      }
      router.push(`/products/${data.id}?created=1`);
      router.refresh();
    } catch {
      setServerError("Network error while saving product.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-4xl space-y-6 rounded-xl border border-[var(--border-hairline)] bg-white p-6 shadow-sm"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--ink-carbon)]">
              Product Details &amp; Category
            </h2>
            <p className="text-xs text-[var(--ink-slate)]">
              Set title, SKU, category, collection placement, pricing, stock, images, and tags.
            </p>
          </div>
          <Link
            href="/categories"
            className="text-xs font-semibold text-[var(--accent-cobalt)] hover:underline"
          >
            Manage Categories →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink-carbon)]">
              Product Title <span className="text-[var(--status-danger)]">*</span>
            </span>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onBlur={() => setTouched((t) => ({ ...t, title: true }))}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Heavyweight Cotton Oversized Tee"
              className={`w-full rounded-md border px-3 py-2 text-sm ${
                errors.title
                  ? "border-[var(--status-danger)]"
                  : "border-[var(--border-hairline)]"
              }`}
            />
            <span className="flex justify-between text-[11px] text-[var(--ink-slate)]">
              <span>
                {errors.title ? (
                  <span className="inline-flex items-center gap-1 text-[var(--status-danger)]">
                    <AlertCircle className="h-3 w-3" />
                    {errors.title}
                  </span>
                ) : (
                  "Shown on storefront & invoices"
                )}
              </span>
              <span className="font-mono">{title.length}/120</span>
            </span>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink-carbon)]">
              SKU <span className="text-[var(--status-danger)]">*</span>
            </span>
            <input
              type="text"
              required
              value={sku}
              onBlur={() => setTouched((t) => ({ ...t, sku: true }))}
              onChange={(e) => setSku(e.target.value)}
              placeholder="ZKT-MEN-001"
              className={`w-full rounded-md border px-3 py-2 font-mono text-sm uppercase ${
                errors.sku
                  ? "border-[var(--status-danger)]"
                  : "border-[var(--border-hairline)]"
              }`}
            />
            {errors.sku && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--status-danger)]">
                <AlertCircle className="h-3 w-3" />
                {errors.sku}
              </span>
            )}
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink-carbon)]">
              Category <span className="text-[var(--status-danger)]">*</span>
            </span>
            <input
              type="text"
              list="zkart-category-options"
              required
              value={category}
              onBlur={() => setTouched((t) => ({ ...t, category: true }))}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Select existing or type new category"
              className={`w-full rounded-md border bg-white px-3 py-2 text-sm ${
                errors.category
                  ? "border-[var(--status-danger)]"
                  : "border-[var(--border-hairline)]"
              }`}
            />
            <datalist id="zkart-category-options">
              {categories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.name)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      category === c.name
                        ? "bg-[var(--ink-carbon)] text-white"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-stone)] text-[var(--ink-carbon)]"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 text-xs">
            <span className="font-medium text-[var(--ink-carbon)]">
              Storefront Collection &amp; Placement
            </span>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as ProductAudience)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
            >
              <option value="unisex">Unisex / General Catalog</option>
              <option value="mens">Men&apos;s Collection (/collections/mens)</option>
              <option value="womens">Women&apos;s Collection (/collections/womens)</option>
            </select>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 font-medium text-[var(--ink-carbon)]">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                Show in New Arrivals
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[var(--ink-carbon)]">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Featured on Home Page
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Place */}
      <div className="grid gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 sm:grid-cols-3">
        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-[var(--ink-carbon)]">
            Selling Price (USD) <span className="text-[var(--status-danger)]">*</span>
          </span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={priceUsd}
            onBlur={() => setTouched((t) => ({ ...t, priceUsd: true }))}
            onChange={(e) => setPriceUsd(e.target.value)}
            className={`w-full rounded-md border bg-white px-3 py-2 font-mono text-sm ${
              errors.priceUsd
                ? "border-[var(--status-danger)]"
                : "border-[var(--border-hairline)]"
            }`}
          />
          <span className="block text-[11px] text-[var(--ink-slate)]">
            ≈ ₹{Math.round(sellingNum * 84).toLocaleString("en-IN")} INR
          </span>
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-[var(--ink-carbon)]">
            MRP / Compare-at Price (Optional)
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={compareAtUsd}
            onChange={(e) => setCompareAtUsd(e.target.value)}
            placeholder="e.g. 69.00"
            className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono text-sm"
          />
          <span className="block text-[11px] text-[var(--ink-slate)]">
            {discountPct > 0
              ? `Displays ${discountPct}% OFF badge`
              : "Shown with strikethrough if higher than price"}
          </span>
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-[var(--ink-carbon)]">
            3D PBR Fallback Model
          </span>
          <select
            value={archetype}
            onChange={(e) => setArchetype(e.target.value as ModelArchetype)}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
          >
            <option value="smart-speaker">Studio Showcase Object (3D)</option>
            <option value="headphones">Studio Headphones (3D)</option>
            <option value="desk-lamp">Architectural Lamp (3D)</option>
            <option value="chronograph-watch">Chronograph Watch (3D)</option>
            <option value="espresso-machine">Espresso Station (3D)</option>
            <option value="ergonomic-chair">Studio Chair (3D)</option>
          </select>
        </label>
      </div>

      {/* Stock Input */}
      <StockHubInput stockByHub={stockByHub} onChange={setStockByHub} />

      {/* Product Images Upload */}
      <ImageUploadField images={images} onChange={setImages} />

      {/* Product Tags Upload */}
      <TagUploadField tags={tags} onChange={setTags} />

      {/* Description & Customs */}
      <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">
            Product Description
          </span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe fabric, specs, fit, warranty, or key features..."
            className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
          />
        </label>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-carbon)]"
        >
          {showAdvanced ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          Subtitle, HS Customs Code &amp; Shipping Weight
        </button>

        {showAdvanced && (
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <label className="block space-y-1 text-xs sm:col-span-2">
              <span className="font-medium">Subtitle (Optional)</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short one-line product summary"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Customs HS Code</span>
              <input
                type="text"
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="block space-y-1">
                <span className="font-medium">Origin (ISO-2)</span>
                <input
                  type="text"
                  maxLength={2}
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value.toUpperCase())}
                  className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm uppercase"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-medium">Weight (g)</span>
                <input
                  type="number"
                  min="1"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {serverError && (
        <p className="rounded border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 p-3 text-xs text-[var(--status-danger)]">
          {serverError}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
        <Link
          href="/products"
          className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="bg-brand-gradient rounded-md px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
        >
          {submitting ? "Creating product…" : "Publish Product"}
        </button>
      </div>
    </form>
  );
}
