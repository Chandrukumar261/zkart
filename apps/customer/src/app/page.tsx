import { listProducts } from "@zkart/core/catalog-repo";
import { HomeShowcase } from "@/components/storefront/home-showcase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await listProducts();
  return <HomeShowcase products={products} />;
}
