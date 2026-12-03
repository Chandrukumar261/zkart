import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { listProducts } from "@zkart/core/catalog-repo";

export const dynamic = "force-dynamic";

export default async function CollectionsDirectoryPage() {
  const products = await listProducts();

  const collections = [
    {
      href: "/collections/new-arrivals",
      title: "New Arrivals 2026",
      badge: `${products.filter((p) => p.isNewArrival).length} fresh releases`,
      description:
        "Just-launched forged carbon watches, rose-gold studio acoustics, ceramic GMTs, and architectural task lighting.",
      gradient: "from-blue-600 via-indigo-600 to-violet-700",
    },
    {
      href: "/collections/mens",
      title: "Men's Atelier",
      badge: `${products.filter((p) => p.audience === "mens").length} curated pieces`,
      description:
        "Grade-5 titanium chronographs, forged carbon bezels, and planar magnetic studio monitors built for precision.",
      gradient: "from-slate-900 via-blue-900 to-indigo-950",
    },
    {
      href: "/collections/womens",
      title: "Women's Atelier",
      badge: `${products.filter((p) => p.audience === "womens").length} curated pieces`,
      description:
        "Champagne PVD rose-gold headphones, sintered pearl ceramic GMTs, and warm-dimming architectural lighting.",
      gradient: "from-fuchsia-700 via-purple-700 to-indigo-800",
    },
    {
      href: "/catalog",
      title: "Unisex Studio & Living",
      badge: `${products.length} total 3D listings`,
      description:
        "Dual-thermoblock espresso stations, omnidirectional 360° speakers, and dynamic elastomeric studio seating.",
      gradient: "from-cyan-700 via-teal-700 to-emerald-800",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="bg-hero-gradient rounded-2xl p-8 text-white shadow-xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
          <Sparkles className="h-3.5 w-3.5" />
          Curated Global Collections
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
          Identify Every Product by Collection & Fit
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Explore seasonal New Arrivals, Men&apos;s Atelier, Women&apos;s Atelier, and Unisex Studio hardware — every item inspected in real-time 3D.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {collections.map((col) => (
          <Link
            key={col.href}
            href={col.href}
            className={`group flex flex-col justify-between rounded-2xl bg-gradient-to-br ${col.gradient} p-7 text-white shadow-md transition-transform hover:-translate-y-0.5`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                  {col.badge}
                </span>
                <ArrowUpRight className="h-5 w-5 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold">
                {col.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                {col.description}
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/95">
              Explore collection
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
