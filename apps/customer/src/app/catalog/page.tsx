import { listProducts } from "@zkart/core/catalog-repo";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const products = await listProducts();
  return <CatalogBrowser products={products} />;
}
