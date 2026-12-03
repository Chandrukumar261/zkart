"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";

export default function CartPage() {
  const {
    region,
    cart,
    updateQty,
    removeFromCart,
    savedConfigs,
    promoCode,
    setPromoCode,
  } = useCommerce();
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  const subtotalCents = cart.reduce(
    (sum, item) => sum + item.unitPriceUsdCents * item.quantity,
    0,
  );
  const discountCents =
    promoCode.trim().toUpperCase() === "ZKART10"
      ? Math.round(subtotalCents * 0.1)
      : 0;
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const estTaxCents = Math.round(discountedSubtotal * region.taxRate);
  const estDutyCents = Math.round(discountedSubtotal * region.dutyRate);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    setPromoCode(cleaned);
    if (cleaned === "ZKART10") {
      setPromoMessage("Applied 10% global studio discount.");
    } else if (!cleaned) {
      setPromoMessage(null);
    } else {
      setPromoMessage("Try code ZKART10 for 10% off.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--ink-carbon)]">
          Shopping Bag
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-slate)]">
          Calculated in {region.currency} for delivery to {region.country}.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 rounded-lg border border-[var(--border-hairline)] bg-white p-10 text-center">
          <p className="text-base font-semibold text-[var(--ink-carbon)]">
            Your bag is empty
          </p>
          <p className="mt-1 text-sm text-[var(--ink-slate)]">
            Explore the 3D catalog to configure materials and add products.
          </p>
          <Link
            href="/catalog"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-5 py-2.5 text-sm font-medium text-white"
          >
            Browse catalog
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={item.sku}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="h-12 w-12 shrink-0 rounded-md border border-[var(--border-hairline)]"
                    style={{ backgroundColor: item.finishColor }}
                  />
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-display text-base font-semibold text-[var(--ink-carbon)] hover:text-[var(--accent-cobalt)]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[var(--ink-slate)]">
                      {item.finishName} · SKU {item.sku} · HS {item.hsCode}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-white">
                    <button
                      type="button"
                      onClick={() => updateQty(item.sku, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums px-3 text-xs font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.sku, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="tabular-nums w-24 text-right text-sm font-semibold">
                    {formatFromUsdCents(
                      item.unitPriceUsdCents * item.quantity,
                      region,
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.sku)}
                    aria-label="Remove item"
                    className="p-1.5 text-[var(--ink-slate)] hover:text-[var(--status-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            {savedConfigs.length > 0 && (
              <div className="pt-6">
                <h2 className="text-sm font-semibold text-[var(--ink-carbon)]">
                  Saved 3D Configurations ({savedConfigs.length})
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {savedConfigs.map((cfg) => (
                    <Link
                      key={`${cfg.productId}-${cfg.finishId}`}
                      href={`/products/${cfg.slug}`}
                      className="flex items-center justify-between rounded-md border border-[var(--border-hairline)] bg-white p-3 text-xs hover:border-[var(--accent-cobalt)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: cfg.finishColor }}
                        />
                        <div>
                          <p className="font-medium text-[var(--ink-carbon)]">
                            {cfg.title}
                          </p>
                          <p className="text-[var(--ink-slate)]">{cfg.finishName}</p>
                        </div>
                      </div>
                      <span className="tabular-nums font-medium">
                        {formatFromUsdCents(cfg.priceUsdCents, region)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-lg border border-[var(--border-hairline)] bg-white p-6 lg:col-span-4">
            <h2 className="font-display text-lg font-semibold text-[var(--ink-carbon)]">
              Order Estimate
            </h2>

            <form onSubmit={handleApplyPromo} className="mt-4 flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (ZKART10)"
                className="flex-1 rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-stone)]"
              >
                Apply
              </button>
            </form>
            {promoMessage && (
              <p className="mt-1.5 text-xs text-[var(--accent-cobalt)]">
                {promoMessage}
              </p>
            )}

            <dl className="mt-5 space-y-2.5 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--ink-slate)]">Subtotal</dt>
                <dd className="tabular-nums font-medium">
                  {formatFromUsdCents(subtotalCents, region)}
                </dd>
              </div>
              {discountCents > 0 && (
                <div className="flex justify-between text-[var(--status-success)]">
                  <dt>Discount (ZKART10)</dt>
                  <dd className="tabular-nums font-medium">
                    -{formatFromUsdCents(discountCents, region)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--ink-slate)]">{region.taxLabel}</dt>
                <dd className="tabular-nums font-medium">
                  {formatFromUsdCents(estTaxCents, region)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--ink-slate)]">Est. Import Duty</dt>
                <dd className="tabular-nums font-medium">
                  {formatFromUsdCents(estDutyCents, region)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border-hairline)] pt-3 text-sm font-bold text-[var(--ink-carbon)]">
                <dt>Estimated Total</dt>
                <dd className="tabular-nums">
                  {formatFromUsdCents(
                    discountedSubtotal + estTaxCents + estDutyCents,
                    region,
                  )}
                </dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-95"
            >
              Continue to checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
