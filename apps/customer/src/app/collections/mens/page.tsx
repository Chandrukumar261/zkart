import { listProducts } from "@zkart/core/catalog-repo";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function MensCollectionPage() {
  const products = await listProducts();
  return (
    <CatalogBrowser
      products={products}
      pageTitle="Men's Atelier Collection"
      pageSubtitle="Precision Grade-5 titanium GMTs, forged carbon chronographs, and studio reference acoustics."
      initialCollection="mens"
      bannerGradient="from-slate-900 via-blue-900 to-indigo-950"
    />
  );
}
