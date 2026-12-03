"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ProductDTO } from "@zkart/core/catalog-types";

const HUBS = ["US-East", "EU-Central", "APAC-SG", "IN-MUM"];

export function InventoryAdminClient({
  initialProducts,
  canWrite,
}: {
  initialProducts: ProductDTO[];
  canWrite: boolean;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [savingCell, setSavingCell] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (lowStockOnly) {
        return HUBS.some((h) => (p.stockByHub[h] ?? 0) < 20);
      }
      return true;
    });
  }, [products, search, lowStockOnly]);

  const adjustStock = async (productId: string, hub: string, delta: number) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    const current = target.stockByHub[hub] ?? 0;
    const nextQty = Math.max(0, current + delta);
    const cellKey = `${productId}_${hub}`;
    setSavingCell(cellKey);

    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, hub, quantity: nextQty }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId
              ? { ...p, stockByHub: { ...p.stockByHub, [hub]: nextQty } }
              : p,
          ),
        );
      }
    } finally {
      setSavingCell(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-slate)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter warehouse matrix by SKU or title"
            className="w-full rounded-md border border-[var(--border-hairline)] py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          <span>Low stock hubs only (&lt; 20 units)</span>
        </label>
      </div>

      <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
              <tr>
                <th className="px-4 py-2.5 text-left">SKU & Product</th>
                {HUBS.map((hub) => (
                  <th key={hub} className="px-4 py-2.5 text-right">
                    {hub}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((product, idx) => (
                <tr
                  key={product.id}
                  className={
                    idx % 2 === 1 ? "bg-[var(--surface-stone)]/25" : "bg-white"
                  }
                >
                  <td className="px-4 py-3 text-left">
                    <p className="font-semibold">{product.title}</p>
                    <p className="font-mono text-[var(--ink-slate)]">
                      {product.sku}
                    </p>
                  </td>
                  {HUBS.map((hub) => {
                    const qty = product.stockByHub[hub] ?? 0;
                    const busy = savingCell === `${product.id}_${hub}`;
                    return (
                      <td key={hub} className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2 rounded border border-[var(--border-hairline)] bg-white px-2 py-1">
                          {canWrite && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => adjustStock(product.id, hub, -1)}
                              className="px-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                            >
                              -
                            </button>
                          )}
                          <span
                            className={`tabular-nums font-mono w-7 text-center font-semibold ${
                              qty < 20 ? "text-[var(--status-warning)]" : ""
                            }`}
                          >
                            {qty}
                          </span>
                          {canWrite && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => adjustStock(product.id, hub, 1)}
                              className="px-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                            >
                              +
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
