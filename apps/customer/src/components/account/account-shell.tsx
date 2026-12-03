"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  MapPin,
  Package,
  RotateCcw,
  Settings,
} from "lucide-react";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders & Invoices", icon: Package },
  { href: "/account/returns", label: "Returns & Exchanges", icon: RotateCcw },
  { href: "/account/addresses", label: "Address Book & Wallet", icon: MapPin },
  { href: "/account/settings", label: "Settings & Avatar", icon: Settings },
];

export function AccountShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="bg-hero-gradient rounded-2xl p-7 text-white shadow-lg">
        <p className="text-xs font-medium text-indigo-200">Customer Portal</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-200">{subtitle}</p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav aria-label="Customer portal navigation" className="space-y-1">
            {ACCOUNT_LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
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
        </aside>

        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
