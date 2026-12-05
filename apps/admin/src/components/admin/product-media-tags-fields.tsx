"use client";

import { useRef, useState } from "react";
import {
  ImagePlus,
  Package,
  Plus,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";

export const DEFAULT_HUBS = ["IN-MUM", "US-East", "EU-Central", "APAC-SG"] as const;

export const SUGGESTED_TAGS = [
  "bestseller",
  "new-season",
  "featured",
  "limited",
  "mens",
  "womens",
  "cotton",
  "premium",
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image file"));
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new window.Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);
        let compressed = canvas.toDataURL("image/webp", 0.88);
        if (!compressed.startsWith("data:image/")) {
          compressed = canvas.toDataURL("image/jpeg", 0.86);
        }
        if (compressed.length > 480000) {
          const smaller = canvas.toDataURL("image/webp", 0.76);
          if (smaller.startsWith("data:image/")) compressed = smaller;
        }
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function ImageUploadField({
  images,
  onChange,
  disabled = false,
  maxImages = 10,
  label = "Product Images",
}: {
  images: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  maxImages?: number;
  label?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    setUploading(true);
    setError(null);
    try {
      const remaining = Math.max(0, maxImages - images.length);
      const selected = Array.from(files).slice(0, remaining);
      const nextUrls: string[] = [];
      for (const file of selected) {
        if (!file.type.startsWith("image/")) {
          setError(`Skipped ${file.name}: not an image file.`);
          continue;
        }
        const compressed = await compressImageFile(file);
        nextUrls.push(compressed);
      }
      if (nextUrls.length > 0) {
        onChange([...images, ...nextUrls]);
      }
    } catch {
      setError("Failed to process selected image(s).");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed || images.length >= maxImages) return;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("/")) {
      setError("Enter a valid image URL starting with https:// or /");
      return;
    }
    setError(null);
    onChange([...images, trimmed]);
    setUrlInput("");
  };

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-[var(--ink-carbon)]">{label}</span>
          <p className="text-[11px] text-[var(--ink-slate)]">
            Upload photos from your computer/phone or paste image links ({images.length}/{maxImages}). First image is the storefront cover.
          </p>
        </div>
        {!disabled && (
          <button
            type="button"
            disabled={uploading || images.length >= maxImages}
            onClick={() => fileInputRef.current?.click()}
            className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading…" : "Upload Image"}
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={maxImages > 1}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      {!disabled && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-[var(--border-hairline)] bg-white p-2.5"
        >
          <ImagePlus className="h-4 w-4 shrink-0 text-[var(--ink-slate)]" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Drop image files here or paste https://... image URL"
            className="min-w-[180px] flex-1 bg-transparent text-xs outline-none"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim() || images.length >= maxImages}
            className="rounded border border-[var(--border-hairline)] px-2.5 py-1 font-medium text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)] disabled:opacity-40"
          >
            Add URL
          </button>
        </div>
      )}

      {error && (
        <p className="text-[11px] font-medium text-[var(--status-danger)]">
          {error}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((src, index) => (
            <div
              key={`${src.slice(0, 32)}-${index}`}
              className="group relative overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`Product upload ${index + 1}`}
                className="h-24 w-full object-cover"
              />
              {index === 0 && (
                <span className="bg-brand-gradient absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                  Cover
                </span>
              )}
              {!disabled && (
                <div className="flex items-center justify-between gap-1 border-t border-[var(--border-hairline)] bg-white px-2 py-1 text-[10px]">
                  {index > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const copy = [...images];
                        const [picked] = copy.splice(index, 1);
                        onChange([picked, ...copy]);
                      }}
                      className="inline-flex items-center gap-0.5 font-medium text-[var(--accent-cobalt)] hover:underline"
                    >
                      <Star className="h-2.5 w-2.5" />
                      Set cover
                    </button>
                  ) : (
                    <span className="font-medium text-[var(--ink-slate)]">Primary</span>
                  )}
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => onChange(images.filter((_, i) => i !== index))}
                    className="rounded p-0.5 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TagUploadField({
  tags,
  onChange,
  disabled = false,
}: {
  tags: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");

  const mergeTags = (incoming: string[]) => {
    const clean = incoming
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    if (clean.length === 0) return;
    onChange(Array.from(new Set([...tags, ...clean])).slice(0, 50));
  };

  const handleCommitDraft = () => {
    if (!draft.trim()) return;
    mergeTags(draft.split(/[\n,;]+/));
    setDraft("");
  };

  const handleTagFile = async (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    const text = await files[0].text();
    mergeTags(text.split(/[\r\n,;]+/));
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-carbon)]">
            <Tag className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
            Product Tags ({tags.length})
          </span>
          <p className="text-[11px] text-[var(--ink-slate)]">
            Type tags separated by commas, click presets, or upload a .txt / .csv tag list.
          </p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-1.5 font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
            Upload Tags (.txt/.csv)
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".txt,.csv,text/plain,text/csv"
        disabled={disabled}
        onChange={(e) => handleTagFile(e.target.files)}
        className="hidden"
      />

      {!disabled && (
        <>
          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  handleCommitDraft();
                }
              }}
              placeholder="Add tags (e.g. cotton, slim-fit, bestseller) and press Enter"
              className="flex-1 rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleCommitDraft}
              disabled={!draft.trim()}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-cobalt)] px-3 py-2 font-semibold text-white disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Tag
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--ink-slate)]">Quick add:</span>
            {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => mergeTags([preset])}
                className="rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-0.5 text-[11px] text-[var(--ink-slate)] hover:border-[var(--accent-cobalt)] hover:text-[var(--ink-carbon)]"
              >
                + {preset}
              </button>
            ))}
          </div>
        </>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-cobalt)]/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-cobalt)]"
            >
              #{tag}
              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => onChange(tags.filter((t) => t !== tag))}
                  className="rounded-full hover:bg-[var(--accent-cobalt)]/20"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
          {!disabled && tags.length > 1 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="ml-1 text-[11px] text-[var(--ink-slate)] underline hover:text-[var(--status-danger)]"
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function StockHubInput({
  stockByHub,
  onChange,
  disabled = false,
}: {
  stockByHub: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
  disabled?: boolean;
}) {
  const [quickQty, setQuickQty] = useState("");
  const total = Object.values(stockByHub).reduce((s, n) => s + (Number(n) || 0), 0);

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/35 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-carbon)]">
            <Package className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
            Inventory Stock Input (Total: {total} units)
          </span>
          <p className="text-[11px] text-[var(--ink-slate)]">
            Enter stock per fulfillment hub or apply one quantity across all hubs.
          </p>
        </div>

        {!disabled && (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              value={quickQty}
              onChange={(e) => setQuickQty(e.target.value)}
              placeholder="Qty"
              className="w-20 rounded border border-[var(--border-hairline)] bg-white px-2 py-1 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => {
                const qty = Math.max(0, Math.round(Number(quickQty) || 0));
                const next: Record<string, number> = {};
                for (const hub of DEFAULT_HUBS) {
                  next[hub] = qty;
                }
                onChange(next);
              }}
              className="rounded border border-[var(--border-hairline)] bg-white px-2.5 py-1 font-medium hover:bg-[var(--surface-stone)]"
            >
              Set All Hubs
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DEFAULT_HUBS.map((hub) => (
          <label key={hub} className="block space-y-1">
            <span className="text-[11px] font-medium text-[var(--ink-slate)]">
              {hub}
            </span>
            <input
              type="number"
              min="0"
              disabled={disabled}
              value={stockByHub[hub] ?? 0}
              onChange={(e) =>
                onChange({
                  ...stockByHub,
                  [hub]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                })
              }
              className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-2.5 py-1.5 font-mono text-sm"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
