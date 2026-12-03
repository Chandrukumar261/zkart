import { listProducts } from "@zkart/core/catalog-repo";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function NewArrivalsPage() {
  const products = await listProducts();
  return (
    <CatalogBrowser
      products={products}
      pageTitle="New Arrivals — 2026 Flagship Drops"
      pageSubtitle="Freshly released 3D-ready hardware, forged carbon timepieces, and acoustic editions ready for global delivery."
      initialCollection="new-arrivals"
      bannerGradient="from-blue-600 via-indigo-700 to-violet-800"
    />
  );
}
