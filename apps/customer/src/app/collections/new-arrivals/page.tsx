import { listProducts } from "@zkart/core/catalog-repo";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function NewArrivalsPage() {
  const products = await listProducts();
  return (
    <CatalogBrowser
      products={products}
      pageTitle="New Arrivals"
      pageSubtitle="Newly imported and featured releases across all store categories."
      initialCollection="new-arrivals"
      bannerGradient="from-blue-600 via-indigo-700 to-violet-800"
    />
  );
}
