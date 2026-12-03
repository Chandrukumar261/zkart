"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Globe,
  MapPin,
  Package,
  Palette,
  Settings,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import { useCommerce } from "@/components/providers/commerce-provider";
import { REGIONS, type LocaleCode } from "@zkart/core/i18n";
import { ThemeModeSwitcher } from "@zkart/core/theme-mode";
import { BagDrawer } from "@/components/storefront/bag-drawer";

export function SiteHeader() {
  const pathname = usePathname();
  const { locale, region, strings, setLocale, bagCount } = useCommerce();
  const [bagOpen, setBagOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("Alex Rivera");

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

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/account/settings");
        if (!res.ok) return;
        const data = (await res.json()) as {
          fullName?: string;
          avatarUrl?: string | null;
        };
        if (active) {
          if (data.fullName) setUserName(data.fullName);
          setAvatarUrl(data.avatarUrl ?? null);
        }
      } catch {
        // Ignore non-blocking header profile fetch error
      }
    };
    loadProfile();

    const onProfileChange = () => {
      loadProfile();
    };
    window.addEventListener("zkart_profile_updated", onProfileChange);
    return () => {
      active = false;
      window.removeEventListener("zkart_profile_updated", onProfileChange);
    };
  }, []);

  const navItems = [
    { href: "/collections/new-arrivals", label: "New Arrivals" },
    { href: "/collections/mens", label: "Men's" },
    { href: "/collections/womens", label: "Women's" },
    { href: "/collections", label: "Collections" },
    { href: "/catalog", label: strings.navCatalog },
    { href: "/account", label: "Portal" },
  ];

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 py-4 sm:px-10">
          <div className="flex items-center gap-8 xl:gap-12">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-2.5 font-display text-xl font-bold tracking-tight"
            >
              <span className="bg-brand-gradient flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm">
                Z
              </span>
              <span className="text-brand-gradient">Zkart</span>
            </Link>

            <nav
              aria-label="Customer navigation"
              className="hidden items-center gap-7 lg:flex xl:gap-10"
            >
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" &&
                    item.href !== "/collections" &&
                    pathname.startsWith(item.href));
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
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)] sm:inline-flex"
              title="Customer Portal"
            >
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={userName}
                  width={22}
                  height={22}
                  unoptimized
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <span className="bg-brand-gradient flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white">
                  {initials || <User className="h-3 w-3" />}
                </span>
              )}
              <span className="hidden xl:inline">{userName.split(" ")[0]}</span>
            </Link>

            <div ref={settingsRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-haspopup="menu"
                aria-label="Settings menu"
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
                  aria-label="Display, language, and account settings"
                  className="absolute right-0 z-50 mt-2.5 w-72 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 shadow-xl"
                >
                  <div className="space-y-4">
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-slate)]">
                        <Palette className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                        Appearance Mode
                      </p>
                      <ThemeModeSwitcher />
                    </div>

                    <div className="border-t border-[var(--border-hairline)] pt-3">
                      <label className="block space-y-1.5">
                        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-slate)]">
                          <Globe className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                          Language &amp; Currency
                        </span>
                        <select
                          value={locale}
                          onChange={(e) => setLocale(e.target.value as LocaleCode)}
                          aria-label="Select region and currency"
                          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-semibold text-[var(--ink-carbon)] focus:border-[var(--accent-cobalt)] focus:outline-none"
                        >
                          {Object.values(REGIONS).map((entry) => (
                            <option key={entry.locale} value={entry.locale}>
                              {entry.label} · {entry.currency}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="mt-1.5 text-[11px] text-[var(--ink-slate)]">
                        Region: <strong className="text-[var(--ink-carbon)]">{region.country}</strong> ({region.currency})
                      </p>
                    </div>

                    <div className="space-y-1 border-t border-[var(--border-hairline)] pt-3">
                      <Link
                        href="/account/settings"
                        onClick={() => setSettingsOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
                      >
                        <Settings className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                        Account &amp; Avatar Settings
                      </Link>
                      <Link
                        href="/account/orders"
                        onClick={() => setSettingsOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
                      >
                        <Package className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                        Manage Orders &amp; Invoices
                      </Link>
                      <Link
                        href="/account/addresses"
                        onClick={() => setSettingsOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                        Addresses &amp; Payment Wallet
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="bg-brand-gradient inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>
                {strings.navBag} ({bagCount})
              </span>
            </button>
          </div>
        </div>

        <div className="bg-hero-gradient px-6 py-2.5 text-xs text-white/90 sm:px-10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              Shipping to <strong className="text-white">{region.country}</strong> from hub{" "}
              <strong className="text-white">{region.defaultHub}</strong> · {region.taxLabel}
            </span>
            <div className="flex flex-wrap items-center gap-5 lg:hidden">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap text-xs font-bold tracking-wide text-white hover:underline"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
    </>
  );
}
