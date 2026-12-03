import { listProducts } from "@zkart/core/catalog-repo";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function WomensCollectionPage() {
  const products = await listProducts();
  return (
    <CatalogBrowser
      products={products}
      pageTitle="Women's Atelier Collection"
      pageSubtitle="Champagne rose-gold wireless acoustics, pearl ceramic petite GMTs, and warm architectural lighting."
      initialCollection="womens"
      bannerGradient="from-fuchsia-700 via-purple-700 to-indigo-900"
    />
  );
}
