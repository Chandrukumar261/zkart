"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Globe, Package, Shield } from "lucide-react";
import type { ProductDTO } from "@zkart/core/catalog-types";
import { useCommerce } from "@/components/providers/commerce-provider";
import { trackCustomerEvent } from "@/components/providers/telemetry-tracker";
import { formatFromUsdCents } from "@zkart/core/i18n";
import { Product3DViewer } from "@zkart/core/three-viewer";

export function ProductDetailStudio({ product }: { product: ProductDTO }) {
  const { region, strings, addToCart, savedConfigs, toggleSavedConfig } =
    useCommerce();
  const [finishIndex, setFinishIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [mediaMode, setMediaMode] = useState<"photos" | "3d">(
    product.images && product.images.length > 0 ? "photos" : "3d",
  );

  const selectedFinish =
    product.threeD.finishes[finishIndex] ?? product.threeD.finishes[0];
  const unitPriceUsdCents =
    product.priceUsdCents + selectedFinish.priceDeltaCents;
  const activeSku = `${product.sku}-${selectedFinish.skuSuffix}`;

  const isSaved = savedConfigs.some(
    (item) =>
      item.productId === product.id && item.finishId === selectedFinish.id,
  );

  const estTaxCents = Math.round(unitPriceUsdCents * region.taxRate);
  const estDutyCents = Math.round(unitPriceUsdCents * region.dutyRate);
  const hubStock = product.stockByHub[region.defaultHub] ?? 0;

  const handleAdd = () => {
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      sku: activeSku,
      finishId: selectedFinish.id,
      finishName: selectedFinish.name,
      finishColor: selectedFinish.primaryColor,
      unitPriceUsdCents,
      quantity,
      weightGrams: product.weightGrams,
      hsCode: product.hsCode,
      archetype: product.threeD.archetype,
    });
    trackCustomerEvent({
      eventType: "add_to_bag",
      path: `/products/${product.slug}`,
      productSlug: product.slug,
      productTitle: product.title,
      category: product.category,
      audience: product.audience ?? "unisex",
      finishName: selectedFinish.name,
      locale: region.locale,
      currency: region.currency,
      scrollDepth: 75,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2000);
  };

  return (
    <div className="zkart-container py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[var(--ink-slate)]">
        <Link href="/catalog" className="hover:text-[var(--ink-carbon)]">
          Catalog
        </Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span className="text-[var(--ink-carbon)]">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {product.images && product.images.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMediaMode("photos")}
                  className={`rounded px-3 py-1.5 font-semibold ${
                    mediaMode === "photos"
                      ? "bg-[var(--ink-carbon)] text-white"
                      : "text-[var(--ink-slate)]"
                  }`}
                >
                  Product Photos ({product.images.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode("3d")}
                  className={`rounded px-3 py-1.5 font-semibold ${
                    mediaMode === "3d"
                      ? "bg-[var(--ink-carbon)] text-white"
                      : "text-[var(--ink-slate)]"
                  }`}
                >
                  Interactive 3D Studio
                </button>
              </div>
            </div>
          )}

          {mediaMode === "photos" && product.images && product.images.length > 0 ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.images[activeImageIdx] ?? product.images[0]}
                  alt={product.title}
                  className="h-[300px] w-full object-contain p-2 sm:h-[420px] xl:h-[520px] 2xl:h-[620px]"
                />
              </div>
              {product.images.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImageIdx(i)}
                      className={`overflow-hidden rounded-lg border-2 ${
                        i === activeImageIdx
                          ? "border-[var(--accent-cobalt)]"
                          : "border-[var(--border-hairline)]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${product.title} thumbnail ${i + 1}`}
                        className="h-16 w-16 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Product3DViewer
              title={product.title}
              threeD={product.threeD}
              selectedFinish={selectedFinish}
            />
          )}

          <div className="grid gap-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-3">
            {product.threeD.hotspots.map((hp) => (
              <div
                key={hp.id}
                className="rounded-md border border-[var(--border-hairline)] bg-white p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--ink-carbon)]">
                  {hp.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
                  {hp.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="border-b border-[var(--border-hairline)] pb-5">
            <p className="tabular-nums text-xs text-[var(--ink-slate)]">
              SKU {activeSku} · HS {product.hsCode} · Origin {product.originCountry}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[var(--ink-carbon)]">
              {product.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-slate)]">
              {product.description}
            </p>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-2xl font-bold text-[var(--ink-carbon)]">
                {formatFromUsdCents(unitPriceUsdCents, region)}
              </span>
              {product.compareAtUsdCents && product.compareAtUsdCents > unitPriceUsdCents && (
                <>
                  <span className="tabular-nums text-sm text-[var(--ink-slate)] line-through">
                    {formatFromUsdCents(product.compareAtUsdCents, region)}
                  </span>
                  <span className="rounded-full bg-[var(--status-success)]/15 px-2 py-0.5 text-xs font-bold text-[var(--status-success)]">
                    {Math.round(((product.compareAtUsdCents - unitPriceUsdCents) / product.compareAtUsdCents) * 100)}% OFF
                  </span>
                </>
              )}
              <span className="text-xs text-[var(--ink-slate)]">
                + {formatFromUsdCents(estTaxCents + estDutyCents, region)} est.{" "}
                {region.taxLabel} & duties
              </span>
            </div>

            {product.tags && product.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/catalog?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-stone)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-slate)] hover:border-[var(--accent-cobalt)] hover:text-[var(--ink-carbon)]"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink-carbon)]">
                Surface Finish: {selectedFinish.name}
              </span>
              <span className="text-[var(--ink-slate)]">
                Roughness {selectedFinish.roughness} · Metalness{" "}
                {selectedFinish.metalness}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {product.threeD.finishes.map((finish, index) => (
                <button
                  key={finish.id}
                  type="button"
                  onClick={() => {
                    setFinishIndex(index);
                    trackCustomerEvent({
                      eventType: "3d_finish_swap",
                      path: `/products/${product.slug}`,
                      productSlug: product.slug,
                      productTitle: product.title,
                      category: product.category,
                      audience: product.audience ?? "unisex",
                      finishName: finish.name,
                      locale: region.locale,
                      currency: region.currency,
                    });
                  }}
                  className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-left text-xs transition-colors ${
                    index === finishIndex
                      ? "border-[var(--accent-cobalt)] bg-white font-semibold text-[var(--ink-carbon)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: finish.primaryColor }}
                    />
                    {finish.name}
                  </span>
                  {finish.priceDeltaCents > 0 && (
                    <span className="tabular-nums">
                      +{formatFromUsdCents(finish.priceDeltaCents, region)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="sr-only" htmlFor="qty-select">
              Quantity
            </label>
            <select
              id="qty-select"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2.5 text-sm font-medium"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Qty {n}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-95"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  Added to bag
                </>
              ) : (
                strings.addToBag
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                toggleSavedConfig({
                  productId: product.id,
                  slug: product.slug,
                  title: product.title,
                  finishId: selectedFinish.id,
                  finishName: selectedFinish.name,
                  finishColor: selectedFinish.primaryColor,
                  priceUsdCents: unitPriceUsdCents,
                })
              }
              title="Save 3D configuration"
              className={`rounded-md border p-2.5 ${
                isSaved
                  ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/10 text-[var(--accent-cobalt)]"
                  : "border-[var(--border-hairline)] bg-white text-[var(--ink-carbon)]"
              }`}
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 rounded-md border border-[var(--border-hairline)] bg-white p-4 text-xs">
            <div className="flex items-center gap-2.5">
              <Package className="h-4 w-4 text-[var(--accent-cobalt)]" />
              <span>
                <strong>{hubStock} units</strong> available in{" "}
                <strong>{region.defaultHub}</strong> hub ({product.weightGrams}g)
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-[var(--accent-cobalt)]" />
              <span>
                Ships DDP to {region.country} via DHL Express or FedEx International
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-[var(--accent-cobalt)]" />
              <span>
                30-day self-service RMA returns and 2-year international hardware warranty
              </span>
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <p className="text-xs font-semibold text-[var(--ink-carbon)]">
              Global Fulfillment Hubs
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              {Object.entries(product.stockByHub).map(([hub, count]) => (
                <div
                  key={hub}
                  className="flex items-center justify-between rounded border border-[var(--border-hairline)] px-2.5 py-1.5"
                >
                  <span className="text-[var(--ink-slate)]">{hub}</span>
                  <span className="tabular-nums font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
