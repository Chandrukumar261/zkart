import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--border-hairline)] bg-[var(--surface-card)]/80 backdrop-blur-sm">
      <div className="zkart-container grid gap-8 py-12 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div className="space-y-2">
          <p className="text-brand-gradient font-display text-lg font-bold">
            Zkart Global
          </p>
          <p className="max-w-xs text-xs leading-relaxed text-[var(--ink-slate)]">
            Worldwide 3D product commerce with calculated landed duties, curated collections, and PCI-SAQ-A payment orchestration.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[var(--ink-carbon)]">Collections</p>
          <ul className="space-y-1.5 text-xs text-[var(--ink-slate)]">
            <li>
              <Link href="/collections/new-arrivals" className="hover:text-[var(--accent-cobalt)]">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link href="/collections/mens" className="hover:text-[var(--accent-cobalt)]">
                Men&apos;s Atelier
              </Link>
            </li>
            <li>
              <Link href="/collections/womens" className="hover:text-[var(--accent-cobalt)]">
                Women&apos;s Atelier
              </Link>
            </li>
            <li>
              <Link href="/collections" className="hover:text-[var(--accent-cobalt)]">
                All Collections
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[var(--ink-carbon)]">Shop</p>
          <ul className="space-y-1.5 text-xs text-[var(--ink-slate)]">
            <li>
              <Link href="/catalog" className="hover:text-[var(--accent-cobalt)]">
                Global 3D Catalog
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-[var(--accent-cobalt)]">
                Shopping Bag
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-[var(--accent-cobalt)]">
                Multi-Currency Checkout
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[var(--ink-carbon)]">Customer Portal</p>
          <ul className="space-y-1.5 text-xs text-[var(--ink-slate)]">
            <li>
              <Link href="/account" className="hover:text-[var(--accent-cobalt)]">
                Account Overview
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="hover:text-[var(--accent-cobalt)]">
                Manage Orders & Invoices
              </Link>
            </li>
            <li>
              <Link href="/account/returns" className="hover:text-[var(--accent-cobalt)]">
                Returns & Exchanges
              </Link>
            </li>
            <li>
              <Link href="/account/settings" className="hover:text-[var(--accent-cobalt)]">
                Profile, Avatar & Settings
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
