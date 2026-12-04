"use client";

import { useState } from "react";
import { FolderPlus, Pencil, Plus, Trash2, X } from "lucide-react";
import type { CategoryDTO } from "@zkart/core/catalog-types";
import { ImageUploadField } from "@/components/admin/product-media-tags-fields";

export function CategoriesAdminClient({
  initialCategories,
  productCountsByCategory,
  canWrite,
  canArchive,
}: {
  initialCategories: CategoryDTO[];
  productCountsByCategory: Record<string, number>;
  canWrite: boolean;
  canArchive: boolean;
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSortOrder, setEditSortOrder] = useState("0");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [renameProducts, setRenameProducts] = useState(true);

  const [confirmDelete, setConfirmDelete] = useState<CategoryDTO | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          imageUrl: images[0] ?? "",
          sortOrder: Math.round(Number(sortOrder) || 0),
          isActive,
        }),
      });
      const data = (await res.json()) as CategoryDTO & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to create category.");
        return;
      }
      setCategories((prev) =>
        [...prev, data].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
      );
      setName("");
      setDescription("");
      setSortOrder("0");
      setImages([]);
      setFeedback(`Added category '${data.name}'.`);
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          name: editName.trim(),
          description: editDescription.trim(),
          imageUrl: editImages[0] ?? "",
          sortOrder: Math.round(Number(editSortOrder) || 0),
          isActive: editActive,
          renameProducts,
        }),
      });
      const data = (await res.json()) as CategoryDTO & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to update category.");
        return;
      }
      setCategories((prev) =>
        prev
          .map((c) => (c.id === editing.id ? data : c))
          .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
      );
      setFeedback(`Updated category '${data.name}'.`);
      setEditing(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: CategoryDTO) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [cat.id] }),
      });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c.id !== cat.id));
        setFeedback(`Deleted category '${cat.name}'.`);
        setConfirmDelete(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const presets = ["Men's Wear", "Women's Wear", "Footwear", "Accessories", "Electronics"];

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-lg border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 px-4 py-2.5 text-xs font-medium text-[var(--ink-carbon)]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-4 py-2.5 text-xs font-medium text-[var(--status-danger)]">
          {error}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[var(--ink-carbon)]">
                <FolderPlus className="h-4 w-4 text-[var(--accent-cobalt)]" />
                Add Store Category
              </h2>
              <p className="text-xs text-[var(--ink-slate)]">
                Categories created here appear in Product forms, Storefront filters, and Customer Menu Bar presets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {presets
                .filter((p) => !categories.some((c) => c.name.toLowerCase() === p.toLowerCase()))
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setName(preset)}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-stone)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent-cobalt)]"
                  >
                    + {preset}
                  </button>
                ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Category Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Men's T-Shirts"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium">Description</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional subtitle shown in catalog"
                className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="block space-y-1">
                <span className="font-medium">Sort Order</span>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                />
              </label>
              <label className="flex items-center gap-2 pt-5 font-medium">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Visible
              </label>
            </div>
          </div>

          <ImageUploadField
            images={images}
            onChange={setImages}
            maxImages={1}
            label="Category Thumbnail Image (Optional)"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {busy ? "Saving…" : "Create Category"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white">
        {categories.length === 0 ? (
          <div className="p-10 text-center text-xs">
            <p className="font-semibold text-[var(--ink-carbon)]">
              No categories created yet
            </p>
            <p className="mt-1 text-[var(--ink-slate)]">
              Use the form above to add your store categories or create products directly.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Category</th>
                  <th className="px-4 py-3 text-left font-semibold">Slug</th>
                  <th className="px-4 py-3 text-right font-semibold">Products</th>
                  <th className="px-4 py-3 text-right font-semibold">Order</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[var(--surface-stone)]/25">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cat.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="h-9 w-9 rounded-md border border-[var(--border-hairline)] object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--surface-stone)] font-display text-xs font-bold text-[var(--ink-carbon)]">
                            {cat.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-[var(--ink-carbon)]">
                            {cat.name}
                          </p>
                          {cat.description && (
                            <p className="text-[11px] text-[var(--ink-slate)]">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--ink-slate)]">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">
                      {productCountsByCategory[cat.name] ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          cat.isActive
                            ? "bg-[var(--status-success)]/15 text-[var(--status-success)]"
                            : "bg-[var(--surface-stone)] text-[var(--ink-slate)]"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(cat);
                              setEditName(cat.name);
                              setEditDescription(cat.description);
                              setEditSortOrder(String(cat.sortOrder));
                              setEditImages(cat.imageUrl ? [cat.imageUrl] : []);
                              setEditActive(cat.isActive);
                              setRenameProducts(true);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2.5 py-1 font-medium hover:bg-[var(--surface-stone)]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                        )}
                        {canArchive && (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(cat)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--status-danger)]/40 px-2.5 py-1 font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <form
            onSubmit={handleEditSave}
            className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[var(--border-hairline)] bg-white p-6 shadow-xl"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Edit Category
                  </h3>
                  <p className="font-mono text-xs text-[var(--ink-slate)]">
                    {editing.slug}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-1 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium">Category Name</span>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium">Description</span>
                <input
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-medium">Sort Order</span>
                  <input
                    type="number"
                    value={editSortOrder}
                    onChange={(e) => setEditSortOrder(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-hairline)] px-3 py-2 font-mono text-sm"
                  />
                </label>
                <label className="flex items-center gap-2 pt-5 font-medium">
                  <input
                    type="checkbox"
                    checked={editActive}
                    onChange={(e) => setEditActive(e.target.checked)}
                  />
                  Active in catalog
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--ink-slate)]">
                <input
                  type="checkbox"
                  checked={renameProducts}
                  onChange={(e) => setRenameProducts(e.target.checked)}
                />
                Also rename existing products in this category
              </label>

              <ImageUploadField
                images={editImages}
                onChange={setEditImages}
                maxImages={1}
                label="Category Image"
              />
            </div>

            <div className="mt-6 flex justify-between border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="bg-brand-gradient rounded-md px-5 py-2 text-xs font-semibold text-white"
              >
                {busy ? "Saving…" : "Save Category"}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-hairline)] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold">
              Delete category &lsquo;{confirmDelete.name}&rsquo;?
            </h3>
            <p className="mt-2 text-xs text-[var(--ink-slate)]">
              This removes the category entry from Category Management. Existing products will keep their product records.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(confirmDelete)}
                className="rounded-md bg-[var(--status-danger)] px-4 py-2 text-xs font-semibold text-white"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
