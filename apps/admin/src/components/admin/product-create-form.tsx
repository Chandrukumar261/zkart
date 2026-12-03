"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import type { ModelArchetype } from "@zkart/core/catalog-types";

export function ProductCreateForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Audio");
  const [priceUsd, setPriceUsd] = useState("299.00");
  const [hsCode, setHsCode] = useState("8518.30.20");
  const [originCountry, setOriginCountry] = useState("US");
  const [weightGrams, setWeightGrams] = useState("1200");
  const [description, setDescription] = useState("");
  const [archetype, setArchetype] = useState<ModelArchetype>("smart-speaker");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const errors = {
    title:
      touched.title && title.trim().length < 2
        ? "Title must be at least 2 characters."
        : null,
    sku:
      touched.sku && sku.trim().length < 3
        ? "SKU must be at least 3 characters (e.g. ZKT-AUD-009)."
        : null,
    priceUsd:
      touched.priceUsd && !(Number(priceUsd) > 0)
        ? "Enter a positive USD price greater than 0."
        : null,
    hsCode:
      touched.hsCode && hsCode.trim().length < 4
        ? "Enter a valid 4+ character customs HS code."
        : null,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ title: true, sku: true, priceUsd: true, hsCode: true });
    if (
      title.trim().length < 2 ||
      sku.trim().length < 3 ||
      !(Number(priceUsd) > 0) ||
      hsCode.trim().length < 4
    ) {
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          description: description.trim() || undefined,
          sku: sku.trim().toUpperCase(),
          category: category.trim(),
          hsCode: hsCode.trim(),
          originCountry: originCountry.trim().toUpperCase() || "US",
          weightGrams: Math.max(1, Math.round(Number(weightGrams) || 1200)),
          priceUsdCents: Math.round(Number(priceUsd) * 100),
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
      className="max-w-2xl space-y-6 rounded-lg border border-[var(--border-hairline)] bg-white p-6"
    >
      <div className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--ink-carbon)]">
          Essential Identification
        </h2>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">
            Product Title <span className="text-[var(--status-danger)]">*</span>
          </span>
          <input
            type="text"
            required
            aria-required="true"
            maxLength={120}
            value={title}
            onBlur={() => setTouched((t) => ({ ...t, title: true }))}
            onChange={(e) => setTitle(e.target.value)}
            className={`w-full rounded-md border px-3 py-2 text-sm ${
              errors.title
                ? "border-[var(--status-danger)]"
                : "border-[var(--border-hairline)]"
            }`}
          />
          <span className="flex justify-between text-[11px] text-[var(--ink-slate)]">
            <span>{errors.title ? <span className="inline-flex items-center gap-1 text-[var(--status-danger)]"><AlertCircle className="h-3 w-3" />{errors.title}</span> : "Displayed on Storefront and tax invoices"}</span>
            <span className="font-mono">{title.length} / 120</span>
          </span>
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">
            SKU <span className="text-[var(--status-danger)]">*</span>
          </span>
          <input
            type="text"
            required
            aria-required="true"
            value={sku}
            onBlur={() => setTouched((t) => ({ ...t, sku: true }))}
            onChange={(e) => setSku(e.target.value)}
            placeholder="ZKT-AUD-009"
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

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
          >
            <option value="Audio">Audio</option>
            <option value="Lighting">Lighting</option>
            <option value="Kitchen Hardware">Kitchen Hardware</option>
            <option value="Timepieces">Timepieces</option>
            <option value="Furniture">Furniture</option>
          </select>
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">
            Base Price (USD) <span className="text-[var(--status-danger)]">*</span>
          </span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            aria-required="true"
            value={priceUsd}
            onBlur={() => setTouched((t) => ({ ...t, priceUsd: true }))}
            onChange={(e) => setPriceUsd(e.target.value)}
            className={`w-full rounded-md border px-3 py-2 font-mono text-sm ${
              errors.priceUsd
                ? "border-[var(--status-danger)]"
                : "border-[var(--border-hairline)]"
            }`}
          />
          {errors.priceUsd && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--status-danger)]">
              <AlertCircle className="h-3 w-3" />
              {errors.priceUsd}
            </span>
          )}
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-[var(--ink-carbon)]">
            3D PBR Archetype Template
          </span>
          <select
            value={archetype}
            onChange={(e) => setArchetype(e.target.value as ModelArchetype)}
            className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
          >
            <option value="smart-speaker">Acoustic Monolith (3D)</option>
            <option value="headphones">Studio Headphones (3D)</option>
            <option value="desk-lamp">Architectural Task Lamp (3D)</option>
            <option value="chronograph-watch">Titanium GMT Watch (3D)</option>
            <option value="espresso-machine">Espresso Station (3D)</option>
            <option value="ergonomic-chair">Ergonomic Studio Chair (3D)</option>
          </select>
        </label>
      </div>

      <div className="border-t border-[var(--border-hairline)] pt-4">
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
          Advanced Customs, Weight & Editorial Copy
        </button>

        {showAdvanced && (
          <div className="mt-4 space-y-4">
            <label className="block space-y-1.5 text-xs">
              <span className="font-medium">Subtitle (Optional)</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Global precision hardware edition"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium">
                Customs HS Code <span className="text-[var(--status-danger)]">*</span>
              </span>
              <input
                type="text"
                value={hsCode}
                onBlur={() => setTouched((t) => ({ ...t, hsCode: true }))}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
              {errors.hsCode && (
                <span className="text-[11px] text-[var(--status-danger)]">
                  {errors.hsCode}
                </span>
              )}
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium">Country of Origin (ISO-2)</span>
              <input
                type="text"
                maxLength={2}
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm uppercase"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium">Package Weight (grams)</span>
              <input
                type="number"
                min="1"
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium">Description (Optional)</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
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
          className="rounded-md bg-[var(--accent-cobalt)] px-5 py-2 text-xs font-medium text-white hover:opacity-95 disabled:opacity-60"
        >
          {submitting ? "Creating product…" : "Create 3D product"}
        </button>
      </div>
    </form>
  );
}
