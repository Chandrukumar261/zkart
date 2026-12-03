"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";

export function BagDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { region, cart, updateQty, removeFromCart } = useCommerce();

  if (!open) return null;

  const subtotalCents = cart.reduce(
    (sum, item) => sum + item.unitPriceUsdCents * item.quantity,
    0,
  );
  const estTaxDutyCents = Math.round(
    subtotalCents * (region.taxRate + region.dutyRate),
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]">
      <aside
        aria-label="Shopping bag drawer"
        className="flex h-full w-full max-w-md flex-col justify-between border-l border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 text-[var(--ink-carbon)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[var(--accent-cobalt)]" />
            <h2 className="font-display text-lg font-bold">
              Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag drawer"
            className="rounded p-1 text-[var(--ink-slate)] hover:bg-[var(--surface-stone)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {cart.length === 0 ? (
            <div className="py-12 text-center text-xs">
              <p className="font-semibold text-[var(--ink-carbon)]">
                Your bag is empty
              </p>
              <p className="mt-1 text-[var(--ink-slate)]">
                Inspect any 3D listing and choose a finish to add it here.
              </p>
              <Link
                href="/catalog"
                onClick={onClose}
                className="mt-4 inline-block rounded-md bg-[var(--accent-cobalt)] px-4 py-2 font-medium text-white"
              >
                Browse 3D catalog
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.map((item) => (
                <li
                  key={item.sku}
                  className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 h-9 w-9 shrink-0 rounded border border-[var(--border-hairline)]"
                      style={{ backgroundColor: item.finishColor }}
                    />
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={onClose}
                        className="font-semibold hover:text-[var(--accent-cobalt)]"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[var(--ink-slate)]">
                        {item.finishName} · {item.sku}
                      </p>
                      <div className="mt-2 inline-flex items-center rounded border border-[var(--border-hairline)]">
                        <button
                          type="button"
                          onClick={() => updateQty(item.sku, item.quantity - 1)}
                          className="px-2 py-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tabular-nums px-2 font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.sku, item.quantity + 1)}
                          className="px-2 py-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="tabular-nums font-semibold">
                      {formatFromUsdCents(
                        item.unitPriceUsdCents * item.quantity,
                        region,
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.sku)}
                      aria-label={`Remove ${item.title}`}
                      className="mt-2 text-[var(--ink-slate)] hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--ink-slate)]">Subtotal</span>
              <span className="tabular-nums font-semibold">
                {formatFromUsdCents(subtotalCents, region)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-slate)]">
                Est. {region.taxLabel} & Duties
              </span>
              <span className="tabular-nums">
                {formatFromUsdCents(estTaxDutyCents, region)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/cart"
                onClick={onClose}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2.5 text-center font-medium hover:bg-[var(--surface-stone)]"
              >
                Full bag
              </Link>
              <Link
                href="/checkout"
                onClick={onClose}
                className="rounded-md bg-[var(--accent-cobalt)] px-4 py-2.5 text-center font-medium text-white hover:opacity-95"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
