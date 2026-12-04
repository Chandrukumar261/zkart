import { listCategories, listProducts } from "@zkart/core/catalog-repo";
import {
  CatalogBrowser,
  type CollectionFilter,
} from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; collection?: string; tag?: string }>;
}) {
  const [products, categories, query] = await Promise.all([
    listProducts(),
    listCategories({ includeInactive: false }),
    searchParams,
  ]);

  const validCollections = new Set<CollectionFilter>([
    "all",
    "new-arrivals",
    "mens",
    "womens",
    "unisex",
  ]);
  const initialCollection =
    query.collection && validCollections.has(query.collection as CollectionFilter)
      ? (query.collection as CollectionFilter)
      : "all";

  return (
    <CatalogBrowser
      products={products}
      managedCategories={categories}
      initialCategory={query.category ?? "All"}
      initialTag={query.tag ?? ""}
      initialCollection={initialCollection}
    />
  );
}
