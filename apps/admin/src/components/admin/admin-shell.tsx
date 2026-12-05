"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  BarChart3,
  Bot,
  Box,
  ChevronDown,
  ClipboardList,
  Contact,
  FolderTree,
  LogOut,
  Menu,
  Palette,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Warehouse,
  Webhook,
  X,
} from "lucide-react";
import { ThemeModeSwitcher } from "@zkart/core/theme-mode";
import type { AdminPermission, AdminRole } from "@/lib/admin-auth";
import { CommandPalette } from "@/components/admin/command-palette";

const ROLE_LABELS: Record<AdminRole, string> = {
  "org:admin": "Administrator",
  "org:merchandiser": "Merchandiser",
  "org:warehouse_ops": "Warehouse",
  "org:finance": "Finance",
  "org:support": "Support",
};

const ACCESS_LABELS: Partial<Record<AdminPermission, string>> = {
  "analytics:read": "CRM & Analytics",
  "products:read": "Catalog",
  "orders:read": "Orders",
  "inventory:read": "Inventory",
  "ledger:read": "Finance",
  "integrations:read": "Settings",
};

const ADMIN_LINKS: {
  href: string;
  label: string;
  permission: AdminPermission;
  icon: typeof BarChart3;
}[] = [
  { href: "/", label: "Dashboard", permission: "analytics:read", icon: BarChart3 },
  { href: "/crm", label: "Customers", permission: "analytics:read", icon: Contact },
  { href: "/products", label: "Products", permission: "products:read", icon: Box },
  { href: "/categories", label: "Categories", permission: "products:read", icon: FolderTree },
  { href: "/store-menu", label: "Menu Bar", permission: "products:read", icon: Menu },
  { href: "/orders", label: "Orders", permission: "orders:read", icon: ClipboardList },
  { href: "/inventory", label: "Inventory", permission: "inventory:read", icon: Warehouse },
  { href: "/telemetry", label: "Activity", permission: "analytics:read", icon: Activity },
  { href: "/ai", label: "AI Copilot", permission: "analytics:read", icon: Bot },
  { href: "/users", label: "Team", permission: "integrations:read", icon: Users },
  { href: "/integrations", label: "Integrations", permission: "integrations:read", icon: Webhook },
];

export function AdminShell({
  title,
  subtitle,
  staffEmail,
  staffName,
  role,
  permissions,
  children,
}: {
  title: string;
  subtitle: string;
  staffEmail: string;
  staffName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(event.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [settingsOpen]);

  const visibleLinks = ADMIN_LINKS.filter((link) =>
    permissions.includes(link.permission),
  );
  const roleLabel = ROLE_LABELS[role] ?? "Staff";
  const friendlyCapabilities = permissions
    .map((p) => ACCESS_LABELS[p])
    .filter((v): v is string => Boolean(v));

  const initials = staffName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--accent-cobalt)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/90 backdrop-blur-md">
        <div className="zkart-container flex items-center justify-between gap-3 py-3 sm:gap-6 sm:py-4">
          <div className="flex items-center gap-3 sm:gap-8 xl:gap-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle admin mobile menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-tight sm:gap-2.5 sm:text-xl"
            >
              <span className="bg-brand-gradient flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm">
                Z
              </span>
              <span className="text-brand-gradient">Zkart CRM</span>
            </Link>

            <nav
              aria-label="Primary CRM navigation"
              className="hidden items-center gap-7 lg:flex xl:gap-9"
            >
              {visibleLinks.slice(0, 5).map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`whitespace-nowrap px-1 py-1 text-sm font-bold tracking-wide transition-colors ${
                      active
                        ? "text-[var(--accent-cobalt)] underline decoration-[var(--accent-violet)] decoration-2 underline-offset-8"
                        : "text-[var(--ink-carbon)]/85 hover:text-[var(--accent-cobalt)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CommandPalette permissions={permissions} />

            <Link
              href="/ai"
              className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Copilot</span>
            </Link>

            <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs sm:inline-flex">
              <span className="bg-brand-gradient flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white">
                {initials || "OP"}
              </span>
              <span className="font-semibold text-[var(--ink-carbon)]">
                {staffName.split(" ")[0]}
              </span>
            </div>

            <div ref={settingsRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-haspopup="menu"
                aria-label="Admin settings menu"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
              >
                <Settings className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                <span className="hidden sm:inline">Settings</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--ink-slate)] transition-transform ${
                    settingsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {settingsOpen && (
                <div
                  role="menu"
                  aria-label="Display mode and console settings"
                  className="absolute right-0 z-50 mt-2.5 w-64 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-xl"
                >
                  <div className="space-y-3">
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-slate)]">
                        <Palette className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                        Appearance Mode
                      </p>
                      <ThemeModeSwitcher />
                    </div>
                    <div className="border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                      <Link
                        href="/integrations"
                        onClick={() => setSettingsOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                        Integrations &amp; Audit
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile admin navigation"
            className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {visibleLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-brand-gradient text-white shadow-sm"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 text-[var(--ink-carbon)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}

        <div className="bg-hero-gradient py-2 text-[11px] text-white/90 sm:py-2.5 sm:text-xs">
          <div className="zkart-container flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              Zkart CRM · <strong className="text-white">{staffEmail}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {roleLabel}
            </span>
          </div>
        </div>
      </header>

      <div className="zkart-container py-6 sm:py-10">
        <div className="bg-hero-gradient rounded-2xl p-5 text-white shadow-lg sm:p-7">
          <p className="text-xs font-medium text-indigo-200">Zkart CRM</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl 2xl:text-4xl">
            {title}
          </h1>
          <p className="mt-1 text-xs text-slate-200 sm:text-sm">{subtitle}</p>
        </div>

        <div className="mt-6 grid gap-6 sm:mt-8 lg:grid-cols-12 lg:gap-8">
          <aside className="hidden lg:col-span-3 lg:block 2xl:col-span-2">
            <nav aria-label="Admin portal navigation" className="space-y-1">
              {visibleLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-brand-gradient font-semibold text-white shadow-sm"
                        : "text-[var(--ink-slate)] hover:bg-[var(--surface-stone)] hover:text-[var(--ink-carbon)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="bg-card-gradient mt-6 rounded-xl border border-[var(--border-hairline)] p-4 text-xs shadow-sm">
              <p className="font-semibold text-[var(--ink-carbon)]">
                {roleLabel}
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {friendlyCapabilities.map((label) => (
                  <li
                    key={label}
                    className="rounded-md bg-[var(--surface-stone)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-carbon)]"
                  >
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <main id="admin-main" className="min-w-0 lg:col-span-9 2xl:col-span-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
