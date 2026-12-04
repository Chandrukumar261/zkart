"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Search, X } from "lucide-react";
import type { AdminPermission } from "@/lib/admin-auth";

interface PaletteCommand {
  id: string;
  label: string;
  section: string;
  href: string;
  permission: AdminPermission;
}

const COMMANDS: PaletteCommand[] = [
  { id: "go-home", label: "Dashboard", section: "CRM", href: "/", permission: "analytics:read" },
  { id: "go-crm", label: "Customers & Pipeline", section: "CRM", href: "/crm", permission: "analytics:read" },
  { id: "go-ai", label: "AI Copilot", section: "AI", href: "/ai", permission: "analytics:read" },
  { id: "go-telemetry", label: "Customer Activity", section: "Analytics", href: "/telemetry", permission: "analytics:read" },
  { id: "go-products", label: "Products", section: "Catalog", href: "/products", permission: "products:read" },
  { id: "go-categories", label: "Categories", section: "Catalog", href: "/categories", permission: "products:read" },
  { id: "go-store-menu", label: "Customer Menu Bar", section: "Storefront", href: "/store-menu", permission: "products:read" },
  { id: "new-product", label: "Add New Product", section: "Catalog", href: "/products/new", permission: "products:write" },
  { id: "go-orders", label: "Orders & Returns", section: "Sales", href: "/orders", permission: "orders:read" },
  { id: "go-inventory", label: "Inventory", section: "Stock", href: "/inventory", permission: "inventory:read" },
  { id: "go-users", label: "Team", section: "Access", href: "/users", permission: "integrations:read" },
  { id: "go-integrations", label: "Integrations & Audit", section: "System", href: "/integrations", permission: "integrations:read" },
];

export function CommandPalette({
  permissions,
}: {
  permissions: AdminPermission[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS.filter(
      (cmd) =>
        permissions.includes(cmd.permission) &&
        (!q ||
          cmd.label.toLowerCase().includes(q) ||
          cmd.section.toLowerCase().includes(q)),
    );
  }, [permissions, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
      >
        <Command className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
        <span className="hidden md:inline font-semibold">Search</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-24">
          <div className="w-full max-w-lg overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-carbon)] shadow-2xl">
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--ink-slate)]" />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to Admin page or action…"
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-[var(--ink-slate)] hover:bg-[var(--surface-stone)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
              {visibleCommands.length === 0 ? (
                <li className="p-6 text-center text-xs text-[var(--ink-slate)]">
                  No matching commands for your role.
                </li>
              ) : (
                visibleCommands.map((cmd) => (
                  <li key={cmd.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setQuery("");
                        router.push(cmd.href);
                      }}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-xs hover:bg-[var(--surface-stone)]"
                    >
                      <span className="font-medium">{cmd.label}</span>
                      <span className="rounded bg-[var(--surface-stone)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-slate)]">
                        {cmd.section}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
