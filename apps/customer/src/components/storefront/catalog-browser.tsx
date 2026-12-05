"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@zkart/core/catalog-types";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";
import { Product3DViewer } from "@zkart/core/three-viewer";

export type CollectionFilter = "all" | "new-arrivals" | "mens" | "womens" | "unisex";

export function CatalogBrowser({
  products,
  managedCategories = [],
  pageTitle = "Global Product Catalog",
  pageSubtitle,
  initialCollection = "all",
  initialCategory = "All",
  initialTag = "",
  bannerGradient = "from-slate-900 via-indigo-950 to-violet-950",
}: {
  products: ProductDTO[];
  managedCategories?: CategoryDTO[];
  pageTitle?: string;
  pageSubtitle?: string;
  initialCollection?: CollectionFilter;
  initialCategory?: string;
  initialTag?: string;
  bannerGradient?: string;
}) {
  const { region, addToCart } = useCommerce();
  const [query, setQuery] = useState(initialTag);
  const [category, setCategory] = useState(initialCategory);
  const [collection, setCollection] = useState<CollectionFilter>(initialCollection);
  const [inHubOnly, setInHubOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDTO | null>(null);
  const [quickFinishIndex, setQuickFinishIndex] = useState(0);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set([
        ...managedCategories.map((c) => c.name),
        ...products.map((p) => p.category),
      ]),
    );
    return ["All", ...unique];
  }, [managedCategories, products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (collection === "new-arrivals" && !p.isNewArrival) return false;
      if (collection === "mens" && p.audience !== "mens") return false;
      if (collection === "womens" && p.audience !== "womens") return false;
      if (collection === "unisex" && p.audience !== "unisex") return false;

      const matchesCategory = category === "All" || p.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.hsCode.toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(q));
      const matchesHub =
        !inHubOnly || (p.stockByHub[region.defaultHub] ?? 0) > 0;
      return matchesCategory && matchesQuery && matchesHub;
    });
  }, [products, collection, category, query, inHubOnly, region.defaultHub]);

  const collectionTabs: { id: CollectionFilter; label: string }[] = [
    { id: "all", label: "All Products" },
    { id: "new-arrivals", label: "New Arrivals" },
    { id: "mens", label: "Men's" },
    { id: "womens", label: "Women's" },
    { id: "unisex", label: "Unisex Studio" },
  ];

  return (
    <div className="zkart-container py-6 sm:py-8 2xl:py-10">
      <div
        className={`rounded-2xl bg-gradient-to-br ${bannerGradient} p-5 text-white shadow-lg sm:p-7`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-indigo-200">
              Zkart Global Discovery · {region.currency} ({region.defaultHub})
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              {pageTitle}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-200">
              {pageSubtitle ??
                `Pricing converted live to ${region.currency} · Inventory checked against ${region.defaultHub} fulfillment hub.`}
            </p>
          </div>

          <div
            role="group"
            aria-label="Catalog view mode"
            className="inline-flex items-center rounded-md border border-white/20 bg-white/10 p-0.5 text-xs backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium ${
                viewMode === "grid"
                  ? "bg-white text-slate-900"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              3D Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium ${
                viewMode === "list"
                  ? "bg-white text-slate-900"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Spec List
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-4 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {collectionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCollection(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                collection === tab.id
                  ? "bg-brand-gradient text-white shadow-sm"
                  : "border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                    : "border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-carbon)]">
              <input
                type="checkbox"
                checked={inHubOnly}
                onChange={(e) => setInHubOnly(e.target.checked)}
                className="rounded border-[var(--border-hairline)]"
              />
              <span>In stock at {region.defaultHub}</span>
            </label>

            <div className="relative w-full sm:w-auto">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-slate)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, SKU, or HS code"
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-carbon)] sm:w-64 2xl:w-80"
              />
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-10 text-center">
          <SlidersHorizontal className="mx-auto h-6 w-6 text-[var(--ink-slate)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--ink-carbon)]">
            {products.length === 0
              ? "No products in your catalog yet"
              : "No products matched your current filter"}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-slate)]">
            {products.length === 0
              ? "Add or bulk-import your products and categories from the Admin Portal."
              : "Try adjusting your search or filter selections."}
          </p>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setCollection("all");
                setInHubOnly(false);
              }}
              className="bg-brand-gradient mt-3 rounded-md px-4 py-1.5 text-xs font-medium text-white"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((product) => {
            const finish = product.threeD.finishes[0];
            const stock = product.stockByHub[region.defaultHub] ?? 0;
            const audienceLabel =
              product.audience === "mens"
                ? "Men's"
                : product.audience === "womens"
                  ? "Women's"
                  : "Unisex";
            return (
              <article
                key={product.id}
                className="bg-card-gradient flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[var(--surface-stone)] px-2.5 py-0.5 font-medium text-[var(--ink-carbon)]">
                        {audienceLabel}
                      </span>
                      {product.isNewArrival && (
                        <span className="bg-brand-gradient rounded-full px-2.5 py-0.5 font-semibold text-white">
                          New Arrival
                        </span>
                      )}
                    </div>
                    <span className="text-[var(--ink-slate)]">
                      {product.category}
                    </span>
                  </div>

                  {product.images?.[0] ? (
                    <Link href={`/products/${product.slug}`} className="block overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.images[0]}
                        alt={product.title}
                        className="h-52 w-full object-cover transition-transform duration-300 hover:scale-105 sm:h-60 2xl:h-68"
                      />
                    </Link>
                  ) : (
                    <Product3DViewer
                      title={product.title}
                      threeD={product.threeD}
                      selectedFinish={finish}
                      compact
                    />
                  )}
                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[var(--ink-carbon)]">
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-[var(--accent-cobalt)]"
                      >
                        {product.title}
                      </Link>
                    </h2>
                    <div className="text-right">
                      <span className="tabular-nums text-sm font-bold text-[var(--ink-carbon)]">
                        {formatFromUsdCents(product.priceUsdCents, region)}
                      </span>
                      {product.compareAtUsdCents && product.compareAtUsdCents > product.priceUsdCents && (
                        <span className="ml-1.5 text-xs text-[var(--ink-slate)] line-through">
                          {formatFromUsdCents(product.compareAtUsdCents, region)}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-slate)]">
                    {product.subtitle}
                  </p>
                  {product.tags && product.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {product.tags.slice(0, 4).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setQuery(tag)}
                          className="rounded-full bg-[var(--surface-stone)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
                  <span className="tabular-nums text-[var(--ink-slate)]">
                    {stock} in {region.defaultHub}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickViewProduct(product);
                        setQuickFinishIndex(0);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-medium hover:bg-[var(--surface-stone)]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Quick 3D
                    </button>
                    <Link
                      href={`/products/${product.slug}`}
                      className="bg-brand-gradient rounded-md px-3 py-1.5 font-medium text-white hover:opacity-95"
                    >
                      Configure
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {filtered.map((product) => {
            const stock = product.stockByHub[region.defaultHub] ?? 0;
            return (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
              >
                <div>
                  <Link
                    href={`/products/${product.slug}`}
                    className="font-display text-base font-semibold text-[var(--ink-carbon)] hover:text-[var(--accent-cobalt)]"
                  >
                    {product.title}
                  </Link>
                  <p className="mt-0.5 text-[var(--ink-slate)]">
                    {product.category} · {product.audience ?? "unisex"} · SKU{" "}
                    {product.sku} · HS {product.hsCode}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="tabular-nums text-[var(--ink-slate)]">
                    {stock} units ({region.defaultHub})
                  </span>
                  <span className="tabular-nums text-sm font-bold">
                    {formatFromUsdCents(product.priceUsdCents, region)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickViewProduct(product);
                      setQuickFinishIndex(0);
                    }}
                    className="rounded border border-[var(--border-hairline)] px-3 py-1.5 font-medium hover:bg-[var(--surface-stone)]"
                  >
                    Quick 3D
                  </button>
                  <Link
                    href={`/products/${product.slug}`}
                    className="bg-brand-gradient rounded px-3 py-1.5 font-medium text-white"
                  >
                    Configure
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="grid w-full max-w-4xl gap-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 shadow-2xl lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Product3DViewer
                title={quickViewProduct.title}
                threeD={quickViewProduct.threeD}
                selectedFinish={
                  quickViewProduct.threeD.finishes[quickFinishIndex] ??
                  quickViewProduct.threeD.finishes[0]
                }
              />
            </div>

            <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
              <div>
                <div className="flex items-start justify-between">
                  <p className="text-xs text-[var(--ink-slate)]">
                    Quick 3D Studio · {quickViewProduct.sku}
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(null)}
                    className="rounded p-1 text-[var(--ink-slate)] hover:bg-[var(--surface-stone)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold">
                  {quickViewProduct.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
                  {quickViewProduct.description}
                </p>

                <p className="tabular-nums mt-4 text-xl font-bold">
                  {formatFromUsdCents(
                    quickViewProduct.priceUsdCents +
                      (quickViewProduct.threeD.finishes[quickFinishIndex]
                        ?.priceDeltaCents ?? 0),
                    region,
                  )}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {quickViewProduct.threeD.finishes.map((fin, idx) => (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => setQuickFinishIndex(idx)}
                      className={`inline-flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs ${
                        idx === quickFinishIndex
                          ? "border-[var(--accent-cobalt)] font-semibold"
                          : "border-[var(--border-hairline)] text-[var(--ink-slate)]"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: fin.primaryColor }}
                      />
                      {fin.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const fin =
                      quickViewProduct.threeD.finishes[quickFinishIndex] ??
                      quickViewProduct.threeD.finishes[0];
                    addToCart({
                      productId: quickViewProduct.id,
                      slug: quickViewProduct.slug,
                      title: quickViewProduct.title,
                      sku: `${quickViewProduct.sku}-${fin.skuSuffix}`,
                      finishId: fin.id,
                      finishName: fin.name,
                      finishColor: fin.primaryColor,
                      unitPriceUsdCents:
                        quickViewProduct.priceUsdCents + fin.priceDeltaCents,
                      quantity: 1,
                      weightGrams: quickViewProduct.weightGrams,
                      hsCode: quickViewProduct.hsCode,
                      archetype: quickViewProduct.threeD.archetype,
                    });
                    setQuickViewProduct(null);
                  }}
                  className="bg-brand-gradient w-full rounded-md px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Add to bag
                </button>
                <Link
                  href={`/products/${quickViewProduct.slug}`}
                  className="block w-full rounded-md border border-[var(--border-hairline)] px-4 py-2 text-center text-xs font-medium hover:bg-[var(--surface-stone)]"
                >
                  Open full product page
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
