"use client";

import { useState } from "react";
import Link from "next/link";
import { Box, Globe2, ShieldCheck, ArrowUpRight, Sparkles } from "lucide-react";
import type { ProductDTO } from "@zkart/core/catalog-types";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";
import { Product3DViewer } from "@zkart/core/three-viewer";

export function HomeShowcase({ products }: { products: ProductDTO[] }) {
  const { region, strings, addToCart } = useCommerce();
  const heroProduct = products[0];
  const [heroFinishIndex, setHeroFinishIndex] = useState(0);
  const [addedToast, setAddedToast] = useState(false);

  if (!heroProduct) {
    return (
      <div className="zkart-container py-8 sm:py-12">
        <section className="bg-hero-gradient rounded-2xl border border-white/10 p-6 text-white shadow-xl sm:p-10 2xl:p-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
            <Sparkles className="h-3.5 w-3.5" />
            Zkart Live Storefront
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold sm:text-5xl">
            Your Storefront Is Fresh &amp; Ready
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            No products or categories have been imported yet. Open your Admin Portal to add categories, publish products, or run Bulk Import.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="bg-brand-gradient inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold text-white shadow-sm"
            >
              Browse Catalog
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/collections"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
            >
              View Collections
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const activeFinish =
    heroProduct.threeD.finishes[heroFinishIndex] ?? heroProduct.threeD.finishes[0];
  const heroPriceCents = heroProduct.priceUsdCents + activeFinish.priceDeltaCents;

  const handleQuickAdd = () => {
    addToCart({
      productId: heroProduct.id,
      slug: heroProduct.slug,
      title: heroProduct.title,
      sku: `${heroProduct.sku}-${activeFinish.skuSuffix}`,
      finishId: activeFinish.id,
      finishName: activeFinish.name,
      finishColor: activeFinish.primaryColor,
      unitPriceUsdCents: heroPriceCents,
      quantity: 1,
      weightGrams: heroProduct.weightGrams,
      hsCode: heroProduct.hsCode,
      archetype: heroProduct.threeD.archetype,
    });
    setAddedToast(true);
    window.setTimeout(() => setAddedToast(false), 2200);
  };

  const quickCollections = [
    {
      href: "/collections/new-arrivals",
      title: "New Arrivals",
      subtitle: "Latest 2026 seasonal hardware & wearables",
      gradient: "from-blue-600 via-indigo-600 to-violet-600",
    },
    {
      href: "/collections/mens",
      title: "Men's Atelier",
      subtitle: "Titanium chronographs & matte studio acoustic gear",
      gradient: "from-slate-800 via-indigo-900 to-blue-900",
    },
    {
      href: "/collections/womens",
      title: "Women's Atelier",
      subtitle: "Rose-gold acoustics, pearl ceramic GMTs & sculptural light",
      gradient: "from-fuchsia-700 via-purple-700 to-indigo-700",
    },
    {
      href: "/collections",
      title: "All Collections",
      subtitle: "Browse curated themes across 135+ currencies",
      gradient: "from-cyan-700 via-blue-700 to-indigo-800",
    },
  ];

  return (
    <div className="zkart-container py-6 sm:py-8 2xl:py-10">
      <section className="bg-hero-gradient relative overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-xl sm:p-8 2xl:p-12">
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            {heroProduct.images?.[0] ? (
              <div className="overflow-hidden rounded-xl border border-white/15 bg-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroProduct.images[0]}
                  alt={heroProduct.title}
                  className="h-64 w-full object-cover sm:h-80 lg:h-96 2xl:h-[460px]"
                />
              </div>
            ) : (
              <Product3DViewer
                title={heroProduct.title}
                threeD={heroProduct.threeD}
                selectedFinish={activeFinish}
              />
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Flagship 3D Listing · {heroProduct.category}
              </span>
              <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                {strings.heroHeading}
              </h1>
              <p className="max-w-[65ch] text-sm leading-relaxed text-slate-200">
                {strings.heroLead}
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {heroProduct.title}
                  </p>
                  <p className="text-xs text-indigo-200">
                    {activeFinish.name} · HS {heroProduct.hsCode}
                  </p>
                </div>
                <p className="tabular-nums text-xl font-bold text-white">
                  {formatFromUsdCents(heroPriceCents, region)}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {heroProduct.threeD.finishes.map((finish, index) => (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() => setHeroFinishIndex(index)}
                    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      index === heroFinishIndex
                        ? "border-white bg-white text-slate-900"
                        : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: finish.primaryColor }}
                    />
                    {finish.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleQuickAdd}
                className="bg-brand-gradient rounded-md px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
              >
                {addedToast ? "Added to bag" : strings.addToBag}
              </button>
              <Link
                href={`/products/${heroProduct.slug}`}
                className="rounded-md border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/20"
              >
                {strings.configureIn3d}
              </Link>
            </div>
            <p className="text-xs text-indigo-200">{strings.dutiesIncluded}</p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickCollections.map((col) => (
          <Link
            key={col.href}
            href={col.href}
            className={`group rounded-xl bg-gradient-to-br ${col.gradient} p-5 text-white shadow-sm transition-transform hover:-translate-y-0.5`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">{col.title}</h2>
              <ArrowUpRight className="h-4 w-4 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/85">
              {col.subtitle}
            </p>
          </Link>
        ))}
      </section>

      <section className="mt-10 grid gap-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]/90 p-6 md:grid-cols-3">
        <div className="flex gap-3">
          <Box className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cobalt)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--ink-carbon)]">
              Draco + PBR 3D Listings
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
              Inspect PBR, Mesh Wireframe, and Exploded views with spatial hotspots and .glb upload preview.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-violet)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--ink-carbon)]">
              Multi-Hub Global Fulfillment
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
              Routed across US-East, EU-Central, APAC-SG, and IN-MUM with automatic VAT, GST, and DDP duty math.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cobalt)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--ink-carbon)]">
              Unified Payment Orchestration
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
              Stripe 3DS2, Apple/Google Pay, PayPal, Klarna, and Razorpay UPI reconciled to our double-entry ledger.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--ink-carbon)]">
              Worldwide 3D Collection
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-slate)]">
              Identified by collection and target fit — rotate any object or open 3D Studio.
            </p>
          </div>
          <Link
            href="/catalog"
            className="text-sm font-semibold text-[var(--accent-cobalt)] hover:underline"
          >
            View all {products.length} products
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {products.map((product) => {
            const defaultFinish = product.threeD.finishes[0];
            const hubStock = product.stockByHub[region.defaultHub] ?? 0;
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
                    <Link
                      href={`/products/${product.slug}`}
                      className="block overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white"
                    >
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
                      selectedFinish={defaultFinish}
                      compact
                    />
                  )}

                  <div className="mt-4 flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-[var(--ink-carbon)]">
                      <Link
                        href={`/products/${product.slug}`}
                        className="hover:text-[var(--accent-cobalt)]"
                      >
                        {product.title}
                      </Link>
                    </h3>
                    <p className="tabular-nums text-base font-bold text-[var(--ink-carbon)]">
                      {formatFromUsdCents(product.priceUsdCents, region)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-slate)]">
                    {product.subtitle}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs">
                  <span className="text-[var(--ink-slate)]">
                    {hubStock} units in {region.defaultHub}
                  </span>
                  <Link
                    href={`/products/${product.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-cobalt)] hover:underline"
                  >
                    Open 3D studio
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
