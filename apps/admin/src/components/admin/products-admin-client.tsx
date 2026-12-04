"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Box,
  Code2,
  Download,
  FolderTree,
  LayoutGrid,
  Menu,
  Pencil,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CategoryDTO,
  ModelArchetype,
  ProductAudience,
  ProductDTO,
} from "@zkart/core/catalog-types";
import { Product3DViewer } from "@zkart/core/three-viewer";
import {
  ImageUploadField,
  StockHubInput,
  TagUploadField,
} from "@/components/admin/product-media-tags-fields";

type SortField = "title" | "sku" | "price" | "stock";
type SortDir = "asc" | "desc";
type Density = "compact" | "comfortable" | "spacious";

export function ProductsAdminClient({
  initialProducts,
  initialCategories = [],
  canWrite,
  canArchive,
}: {
  initialProducts: ProductDTO[];
  initialCategories?: CategoryDTO[];
  canWrite: boolean;
  canArchive: boolean;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [archivedFilter, setArchivedFilter] = useState<"active" | "archived" | "all">("active");
  const [sortField, setSortField] = useState<SortField>("title");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [density, setDensity] = useState<Density>("comfortable");
  const [viewMode, setViewMode] = useState<"table" | "gallery">("table");
  const [devMode, setDevMode] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState(
    JSON.stringify(
      [
        {
          title: "Apex Obsidian DAC Amplifier",
          sku: "ZKT-AUD-012",
          category: "Audio",
          audience: "mens",
          isNewArrival: true,
          hsCode: "8518.40.20",
          priceUsdCents: 54900,
          archetype: "smart-speaker",
        },
      ],
      null,
      2,
    ),
  );
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectProduct, setInspectProduct] = useState<ProductDTO | null>(null);
  const [editProduct, setEditProduct] = useState<ProductDTO | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editAudience, setEditAudience] = useState<ProductAudience>("unisex");
  const [editIsNewArrival, setEditIsNewArrival] = useState(false);
  const [editHsCode, setEditHsCode] = useState("");
  const [editPriceUsd, setEditPriceUsd] = useState("");
  const [editCompareAtUsd, setEditCompareAtUsd] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editStockByHub, setEditStockByHub] = useState<Record<string, number>>({});
  const [confirmArchive, setConfirmArchive] = useState<{
    ids: string[];
    label: string;
    archive: boolean;
  } | null>(null);
  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState<{
    ids: string[];
    label: string;
  } | null>(null);

  const [undoToast, setUndoToast] = useState<{
    ids: string[];
    previousArchived: boolean;
    message: string;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [hsCode, setHsCode] = useState("8518.30.20");
  const [priceUsd, setPriceUsd] = useState("299");
  const [archetype, setArchetype] = useState<ModelArchetype>("smart-speaker");
  const [busy, setBusy] = useState(false);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set([
          ...initialCategories.map((c) => c.name),
          ...products.map((p) => p.category),
        ]),
      ),
    ],
    [initialCategories, products],
  );

  const totalStock = (p: ProductDTO) =>
    Object.values(p.stockByHub).reduce((s, n) => s + n, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (archivedFilter === "active" && p.isArchived) return false;
        if (archivedFilter === "archived" && !p.isArchived) return false;
        if (categoryFilter !== "All" && p.category !== categoryFilter) {
          return false;
        }
        if (
          q &&
          !p.title.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.hsCode.toLowerCase().includes(q) &&
          !(p.tags ?? []).some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mult = sortDir === "asc" ? 1 : -1;
        if (sortField === "title") return a.title.localeCompare(b.title) * mult;
        if (sortField === "sku") return a.sku.localeCompare(b.sku) * mult;
        if (sortField === "price") {
          return (a.priceUsdCents - b.priceUsdCents) * mult;
        }
        return (totalStock(a) - totalStock(b)) * mult;
      });
  }, [products, search, categoryFilter, archivedFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const rowPadClass =
    density === "compact"
      ? "py-1.5 px-2.5"
      : density === "spacious"
        ? "py-4 px-4"
        : "py-2.5 px-3";

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const pageIds = pageItems.map((p) => p.id);
  const allOnPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const runArchiveMutation = async (ids: string[], isArchived: boolean) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, isArchived }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (ids.includes(p.id) ? { ...p, isArchived } : p)),
        );
        setSelectedIds([]);
        setConfirmArchive(null);
        setUndoToast({
          ids,
          previousArchived: !isArchived,
          message: isArchived
            ? `Archived ${ids.length} product(s).`
            : `Restored ${ids.length} product(s).`,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const runPermanentDelete = async (ids: string[]) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
        setSelectedIds([]);
        setConfirmPermanentDelete(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    setBusy(true);
    try {
      const priceUsdCents = Math.round(Number(editPriceUsd) * 100);
      const mrpCentsRaw = editCompareAtUsd.trim()
        ? Math.round(Number(editCompareAtUsd) * 100)
        : null;
      const compareAtUsdCents =
        mrpCentsRaw && mrpCentsRaw > priceUsdCents ? mrpCentsRaw : null;

      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: [editProduct.id],
          title: editTitle,
          category: editCategory,
          audience: editAudience,
          isNewArrival: editIsNewArrival,
          hsCode: editHsCode,
          priceUsdCents,
          compareAtUsdCents,
          images: editImages,
          tags: editTags,
          stockByHub: editStockByHub,
        }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editProduct.id
              ? {
                  ...p,
                  title: editTitle,
                  category: editCategory,
                  audience: editAudience,
                  isNewArrival: editIsNewArrival,
                  hsCode: editHsCode,
                  priceUsdCents,
                  compareAtUsdCents,
                  images: editImages,
                  tags: editTags,
                  stockByHub: editStockByHub,
                }
              : p,
          ),
        );
        setEditProduct(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sku,
          category,
          hsCode,
          priceUsdCents: Math.round(Number(priceUsd) * 100),
          archetype,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as ProductDTO;
        setProducts((prev) => [created, ...prev]);
        setInspectProduct(created);
        setShowCreateForm(false);
        setTitle("");
        setSku("");
      }
    } finally {
      setBusy(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setArchivedFilter("active");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
          >
            <FolderTree className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
            Manage Categories ({initialCategories.length})
          </Link>
          <Link
            href="/store-menu"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
          >
            <Menu className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
            Customer Menu Bar (Add / Remove Links)
          </Link>
        </div>
        {canWrite && (
          <Link
            href="/products/new"
            className="bg-brand-gradient rounded-md px-3.5 py-1.5 font-semibold text-white shadow-sm hover:opacity-95"
          >
            + Add Product (Image, Price, Stock, Tags)
          </Link>
        )}
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-slate)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products by title, SKU, or HS code"
              className="w-full rounded-md border border-[var(--border-hairline)] py-2 pl-9 pr-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-2"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by archive status"
              value={archivedFilter}
              onChange={(e) => {
                setArchivedFilter(e.target.value as "active" | "archived" | "all");
                setPage(1);
              }}
              className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-2"
            >
              <option value="active">Status: Active</option>
              <option value="archived">Status: Archived</option>
              <option value="all">Status: All</option>
            </select>

            <select
              aria-label="Table row density"
              value={density}
              onChange={(e) => setDensity(e.target.value as Density)}
              className="rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-2"
            >
              <option value="compact">Density: Compact</option>
              <option value="comfortable">Density: Comfortable</option>
              <option value="spacious">Density: Spacious</option>
            </select>

            <div
              role="group"
              aria-label="Products view mode"
              className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 rounded px-2 py-1.5 font-medium ${
                  viewMode === "table"
                    ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                    : "text-[var(--ink-slate)]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                className={`inline-flex items-center gap-1 rounded px-2 py-1.5 font-medium ${
                  viewMode === "gallery"
                    ? "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                    : "text-[var(--ink-slate)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                3D Gallery
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const rows = [
                  ["SKU", "Title", "Category", "HS Code", "USD Price", "Total Stock", "Archived"].join(","),
                  ...filtered.map((p) =>
                    [
                      p.sku,
                      `"${p.title.replace(/"/g, '""')}"`,
                      `"${p.category}"`,
                      p.hsCode,
                      (p.priceUsdCents / 100).toFixed(2),
                      totalStock(p),
                      p.isArchived ? "true" : "false",
                    ].join(","),
                  ),
                ].join("\n");
                const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "zkart-products.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-medium hover:bg-[var(--surface-stone)]"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={() => setDevMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 font-medium ${
                devMode
                  ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/10 text-[var(--accent-cobalt)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-stone)]"
              }`}
              title="Toggle Developer JSON & Schema Inspector"
            >
              <Code2 className="h-3.5 w-3.5" />
              Dev
            </button>

            {canWrite && (
              <button
                type="button"
                onClick={() => {
                  setImportFeedback(null);
                  setShowImportModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-medium hover:bg-[var(--surface-stone)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Import
              </button>
            )}

            {canWrite && (
              <Link
                href="/products/new"
                className="bg-brand-gradient rounded-md px-3.5 py-2 font-medium text-white hover:opacity-95"
              >
                New 3D product
              </Link>
            )}
          </div>
        </div>

        {(search || categoryFilter !== "All" || archivedFilter !== "active") && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--ink-slate)]">Active filters:</span>
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="inline-flex items-center gap-1 rounded bg-[var(--surface-stone)] px-2 py-0.5"
              >
                Query: {search} <X className="h-3 w-3" />
              </button>
            )}
            {categoryFilter !== "All" && (
              <button
                type="button"
                onClick={() => setCategoryFilter("All")}
                className="inline-flex items-center gap-1 rounded bg-[var(--surface-stone)] px-2 py-0.5"
              >
                {categoryFilter} <X className="h-3 w-3" />
              </button>
            )}
            {archivedFilter !== "active" && (
              <button
                type="button"
                onClick={() => setArchivedFilter("active")}
                className="inline-flex items-center gap-1 rounded bg-[var(--surface-stone)] px-2 py-0.5"
              >
                {archivedFilter} <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-[var(--accent-cobalt)] hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {showCreateForm && canWrite && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-white p-5"
        >
          <h2 className="font-display text-lg font-semibold">
            Create 3D Product Listing
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Product title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              required
              placeholder="SKU (e.g. ZKT-AUD-009)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="HS Code"
              value={hsCode}
              onChange={(e) => setHsCode(e.target.value)}
              className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="USD Price"
              value={priceUsd}
              onChange={(e) => setPriceUsd(e.target.value)}
              className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
            />
            <select
              value={archetype}
              onChange={(e) => setArchetype(e.target.value as ModelArchetype)}
              className="rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs sm:col-span-2"
            >
              <option value="smart-speaker">3D Template: Acoustic Monolith</option>
              <option value="headphones">3D Template: Studio Headphones</option>
              <option value="desk-lamp">3D Template: Architectural Lamp</option>
              <option value="chronograph-watch">3D Template: Titanium GMT Watch</option>
              <option value="espresso-machine">3D Template: Espresso Station</option>
              <option value="ergonomic-chair">3D Template: Ergonomic Chair</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-[var(--accent-cobalt)] px-4 py-2 text-xs font-medium text-white disabled:opacity-60"
            >
              {busy ? "Publishing…" : "Publish product"}
            </button>
          </div>
        </form>
      )}

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/5 px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[var(--ink-carbon)]">
              {selectedIds.length} item(s) selected
            </span>
            {selectedIds.length < filtered.length && (
              <button
                type="button"
                onClick={() => setSelectedIds(filtered.map((p) => p.id))}
                className="font-medium text-[var(--accent-cobalt)] hover:underline"
              >
                Select all {filtered.length} matching results
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-[var(--ink-slate)] hover:underline"
            >
              Select none
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canWrite && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res = await fetch("/api/admin/products/bulk-price", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ ids: selectedIds, priceDeltaPercent: 10 }),
                      });
                      if (res.ok) {
                        setProducts((prev) =>
                          prev.map((p) =>
                            selectedIds.includes(p.id)
                              ? { ...p, priceUsdCents: Math.round(p.priceUsdCents * 1.1) }
                              : p,
                          ),
                        );
                        setUndoToast({
                          ids: selectedIds,
                          previousArchived: false,
                          message: `Increased price +10% on ${selectedIds.length} product(s).`,
                        });
                      }
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono font-medium hover:bg-[var(--surface-stone)]"
                >
                  +10% Price
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res = await fetch("/api/admin/products/bulk-price", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ ids: selectedIds, isNewArrival: true }),
                      });
                      if (res.ok) {
                        setProducts((prev) =>
                          prev.map((p) =>
                            selectedIds.includes(p.id)
                              ? { ...p, isNewArrival: true }
                              : p,
                          ),
                        );
                      }
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5 font-medium hover:bg-[var(--surface-stone)]"
                >
                  Tag New Arrival
                </button>
              </>
            )}

            {canArchive && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmArchive({
                      ids: selectedIds,
                      label: `${selectedIds.length} selected product(s)`,
                      archive: true,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded bg-[var(--status-danger)] px-3 py-1.5 font-medium text-white"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive selected
                </button>
                <button
                  type="button"
                  onClick={() => runArchiveMutation(selectedIds, false)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-medium"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore selected
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs">
            <p className="font-semibold text-[var(--ink-carbon)]">
              {products.length === 0
                ? "Catalog is empty"
                : "No results found"}
            </p>
            <p className="mt-1 text-[var(--ink-slate)]">
              {products.length === 0
                ? "Add a product or use Bulk Import to upload your own items and categories."
                : "Try removing some filters or broadening your search."}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 rounded bg-[var(--ink-carbon)] px-3.5 py-1.5 font-medium text-[var(--canvas-porcelain)]"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
                <tr>
                  <th className={`w-10 text-left ${rowPadClass}`}>
                    <input
                      type="checkbox"
                      aria-label="Select all on this page"
                      checked={allOnPageSelected}
                      onChange={toggleSelectPage}
                    />
                  </th>
                  <th className={`text-left ${rowPadClass}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort("title")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ink-carbon)]"
                    >
                      Product
                      {sortField === "title" &&
                        (sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className={`text-left ${rowPadClass}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort("sku")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ink-carbon)]"
                    >
                      SKU / HS
                      {sortField === "sku" &&
                        (sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className={`text-right ${rowPadClass}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort("price")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ink-carbon)]"
                    >
                      Base USD
                      {sortField === "price" &&
                        (sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className={`text-right ${rowPadClass}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort("stock")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[var(--ink-carbon)]"
                    >
                      Total Stock
                      {sortField === "stock" &&
                        (sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        ))}
                    </button>
                  </th>
                  <th className={`text-right ${rowPadClass}`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {pageItems.map((p, idx) => (
                  <tr
                    key={p.id}
                    className={
                      idx % 2 === 1 ? "bg-[var(--surface-stone)]/25" : "bg-white"
                    }
                  >
                    <td className={rowPadClass}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.title}`}
                        checked={selectedIds.includes(p.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(p.id)
                              ? prev.filter((id) => id !== p.id)
                              : [...prev, p.id],
                          )
                        }
                      />
                    </td>
                    <td className={`text-left ${rowPadClass}`}>
                      <div className="flex items-start gap-3">
                        {p.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.images[0]}
                            alt={p.title}
                            className="h-11 w-11 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--surface-stone)] text-[10px] font-bold text-[var(--ink-slate)]">
                            3D
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-[var(--ink-carbon)]">
                            <Link
                              href={`/products/${p.id}`}
                              className="hover:text-[var(--accent-cobalt)] hover:underline"
                            >
                              {p.title}
                            </Link>{" "}
                            {p.isArchived && (
                              <span className="ml-1 rounded bg-[var(--surface-stone)] px-1.5 py-0.5 text-[10px]">
                                Archived
                              </span>
                            )}
                          </p>
                          <p className="text-[var(--ink-slate)]">
                            {p.category} · {p.audience ?? "unisex"}
                            {p.isNewArrival ? " · New Arrival" : ""}
                          </p>
                          {p.tags && p.tags.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {p.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-[var(--accent-cobalt)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-cobalt)]"
                                >
                                  #{tag}
                                </span>
                              ))}
                              {p.tags.length > 3 && (
                                <span className="text-[10px] text-[var(--ink-slate)]">
                                  +{p.tags.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      {devMode && (
                        <pre className="mt-1.5 max-w-sm overflow-x-auto rounded bg-[var(--surface-stone)] p-2 font-mono text-[10px]">
                          {JSON.stringify(
                            {
                              id: p.id,
                              slug: p.slug,
                              audience: p.audience,
                              archetype: p.threeD.archetype,
                              tags: p.tags,
                            },
                            null,
                            0,
                          )}
                        </pre>
                      )}
                    </td>
                    <td className={`text-left font-mono ${rowPadClass}`}>
                      <p>{p.sku}</p>
                      <p className="text-[11px] text-[var(--ink-slate)]">
                        HS {p.hsCode}
                      </p>
                    </td>
                    <td className={`text-right font-mono tabular-nums ${rowPadClass}`}>
                      <p>${(p.priceUsdCents / 100).toFixed(2)}</p>
                      {p.compareAtUsdCents && p.compareAtUsdCents > p.priceUsdCents && (
                        <p className="text-[10px] text-[var(--ink-slate)] line-through">
                          ${(p.compareAtUsdCents / 100).toFixed(2)}
                        </p>
                      )}
                    </td>
                    <td className={`text-right font-mono tabular-nums ${rowPadClass}`}>
                      {totalStock(p)}
                    </td>
                    <td className={`text-right ${rowPadClass}`}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectProduct(p)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 hover:bg-[var(--surface-stone)]"
                          title="Inspect 3D model"
                        >
                          <Box className="h-3 w-3" />
                          3D
                        </button>
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditProduct(p);
                              setEditTitle(p.title);
                              setEditCategory(p.category);
                              setEditAudience(p.audience ?? "unisex");
                              setEditIsNewArrival(Boolean(p.isNewArrival));
                              setEditHsCode(p.hsCode);
                              setEditPriceUsd((p.priceUsdCents / 100).toFixed(2));
                              setEditCompareAtUsd(
                                p.compareAtUsdCents
                                  ? (p.compareAtUsdCents / 100).toFixed(2)
                                  : "",
                              );
                              setEditImages(p.images ?? []);
                              setEditTags(p.tags ?? []);
                              setEditStockByHub(p.stockByHub ?? {});
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 hover:bg-[var(--surface-stone)]"
                            title="Edit product"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                        )}
                        {canArchive && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                p.isArchived
                                  ? runArchiveMutation([p.id], false)
                                  : setConfirmArchive({
                                      ids: [p.id],
                                      label: p.title,
                                      archive: true,
                                    })
                              }
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
                            >
                              {p.isArchived ? "Restore" : "Archive"}
                            </button>
                            {p.isArchived && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmPermanentDelete({
                                    ids: [p.id],
                                    label: p.title,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded border border-[var(--status-danger)]/40 px-2 py-1 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                                title="Delete permanently"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {filtered.length > 0 && viewMode === "gallery" && (
          <div className="grid gap-5 border-t border-[var(--border-hairline)] p-5 md:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-xs"
              >
                <div>
                  <Product3DViewer
                    title={p.title}
                    threeD={p.threeD}
                    selectedFinish={p.threeD.finishes[0]}
                    compact
                  />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${p.id}`}
                      className="font-display text-sm font-bold hover:text-[var(--accent-cobalt)]"
                    >
                      {p.title}
                    </Link>
                    <span className="font-mono font-semibold">
                      ${(p.priceUsdCents / 100).toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-slate)]">
                    {p.sku} · {totalStock(p)} units
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                  <button
                    type="button"
                    onClick={() => setInspectProduct(p)}
                    className="font-medium text-[var(--accent-cobalt)] hover:underline"
                  >
                    Quick 3D
                  </button>
                  <Link
                    href={`/products/${p.id}`}
                    className="rounded border border-[var(--border-hairline)] px-2.5 py-1 font-medium hover:bg-[var(--surface-stone)]"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-4 py-3 text-xs text-[var(--ink-slate)]">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} of{" "}
            {filtered.length} products
          </span>

          <div className="flex items-center gap-3">
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-[var(--border-hairline)] bg-white px-2 py-1"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-[var(--border-hairline)] px-2.5 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="px-2 font-mono">
                {safePage}/{totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-[var(--border-hairline)] px-2.5 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {inspectProduct && (
        <div className="grid gap-6 rounded-lg border border-[var(--border-hairline)] bg-white p-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Product3DViewer
              title={inspectProduct.title}
              threeD={inspectProduct.threeD}
              selectedFinish={inspectProduct.threeD.finishes[0]}
              compact
            />
          </div>
          <div className="space-y-3 text-xs lg:col-span-5">
            <div className="flex items-start justify-between">
              <p className="font-semibold text-[var(--ink-slate)]">
                3D Quick-View Inspector
              </p>
              <button
                type="button"
                onClick={() => setInspectProduct(null)}
                className="p-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h2 className="font-display text-xl font-bold">
              {inspectProduct.title}
            </h2>
            <p className="font-mono text-[var(--ink-slate)]">
              SKU {inspectProduct.sku} · HS {inspectProduct.hsCode}
            </p>
            <div className="space-y-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-3">
              <p>
                <strong>Mesh budget:</strong> {inspectProduct.threeD.polyCount}
              </p>
              <p>
                <strong>Draco size:</strong> {inspectProduct.threeD.dracoSizeMb}
              </p>
              <p>
                <strong>Dimensions:</strong> {inspectProduct.threeD.dimensionsCm}
              </p>
            </div>
          </div>
        </div>
      )}

      {editProduct && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <form
            onSubmit={handleEditSave}
            className="flex h-full w-full max-w-xl flex-col justify-between overflow-y-auto border-l border-[var(--border-hairline)] bg-white p-6 shadow-xl"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Edit {editProduct.title}
                  </h3>
                  <p className="font-mono text-xs text-[var(--ink-slate)]">
                    SKU {editProduct.sku}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditProduct(null)}
                  className="p-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium">Product title</span>
                <input
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs">
                  <span className="font-medium">Category</span>
                  <input
                    required
                    list="quick-edit-cats"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded border border-[var(--border-hairline)] px-3 py-2 text-sm"
                  />
                  <datalist id="quick-edit-cats">
                    {initialCategories.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium">Collection / Audience</span>
                  <select
                    value={editAudience}
                    onChange={(e) => setEditAudience(e.target.value as ProductAudience)}
                    className="w-full rounded border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                  >
                    <option value="unisex">Unisex / General</option>
                    <option value="mens">Men&apos;s</option>
                    <option value="womens">Women&apos;s</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium">Selling Price (USD)</span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={editPriceUsd}
                    onChange={(e) => setEditPriceUsd(e.target.value)}
                    className="w-full rounded border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium">MRP / Compare-at Price (USD)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editCompareAtUsd}
                    onChange={(e) => setEditCompareAtUsd(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium">HS Code</span>
                  <input
                    required
                    value={editHsCode}
                    onChange={(e) => setEditHsCode(e.target.value)}
                    className="w-full rounded border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                  />
                </label>

                <label className="flex items-center gap-2 pt-5 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={editIsNewArrival}
                    onChange={(e) => setEditIsNewArrival(e.target.checked)}
                  />
                  Show in New Arrivals
                </label>
              </div>

              <StockHubInput stockByHub={editStockByHub} onChange={setEditStockByHub} />

              <ImageUploadField images={editImages} onChange={setEditImages} />

              <TagUploadField tags={editTags} onChange={setEditTags} />

              <Link
                href={`/products/${editProduct.id}`}
                className="inline-block text-xs font-medium text-[var(--accent-cobalt)] hover:underline"
              >
                Open full product page (duplicate &amp; danger zone)
              </Link>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => setEditProduct(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="bg-brand-gradient rounded px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmPermanentDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Delete &lsquo;{confirmPermanentDelete.label}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              This will permanently delete the selected product from SQLite. This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPermanentDelete(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Keep product
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runPermanentDelete(confirmPermanentDelete.ids)}
                className="rounded bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmArchive && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Archive &lsquo;{confirmArchive.label}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              Archived products are hidden immediately from the Customer Storefront but remain recoverable from the Admin Archive view.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmArchive(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runArchiveMutation(confirmArchive.ids, confirmArchive.archive)
                }
                className="rounded bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
              >
                Confirm archive
              </button>
            </div>
          </div>
        </div>
      )}

      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-xl rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">
                  Developer Bulk Product Import (JSON)
                </h3>
                <p className="mt-1 text-xs text-[var(--ink-slate)]">
                  Paste an array of product JSON objects to validate and batch-insert into Prisma SQLite.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded p-1 text-[var(--ink-slate)] hover:bg-[var(--surface-stone)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={9}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="mt-4 w-full rounded-md border border-[var(--border-hairline)] p-3 font-mono text-xs"
            />

            {importFeedback && (
              <p className="mt-2 rounded bg-[var(--surface-stone)] p-2.5 text-xs">
                {importFeedback}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Close
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setImportFeedback(null);
                  try {
                    const items = JSON.parse(importText) as unknown;
                    const res = await fetch("/api/admin/products/import", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ items }),
                    });
                    const data = (await res.json()) as {
                      importedCount?: number;
                      skippedCount?: number;
                      errors?: string[];
                      error?: string;
                    };
                    if (!res.ok) {
                      setImportFeedback(data.error ?? "Import failed");
                      return;
                    }
                    setImportFeedback(
                      `Imported ${data.importedCount ?? 0}, skipped ${data.skippedCount ?? 0}. ${data.errors?.join("; ") ?? ""}`,
                    );
                    const fresh = await fetch("/api/admin/products");
                    if (fresh.ok) {
                      setProducts((await fresh.json()) as ProductDTO[]);
                    }
                  } catch {
                    setImportFeedback("Invalid JSON syntax. Expecting a JSON array.");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="bg-brand-gradient rounded px-4 py-2 text-xs font-semibold text-white"
              >
                {busy ? "Importing…" : "Validate & Import"}
              </button>
            </div>
          </div>
        </div>
      )}

      {undoToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-4 rounded-md bg-[var(--ink-carbon)] px-4 py-3 text-xs text-[var(--canvas-porcelain)] shadow-lg">
          <span>{undoToast.message}</span>
          <button
            type="button"
            onClick={async () => {
              const target = undoToast;
              setUndoToast(null);
              await runArchiveMutation(target.ids, target.previousArchived);
            }}
            className="font-semibold text-blue-300 underline"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setUndoToast(null)}
            className="text-white/60 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
