import { notFound } from "next/navigation";
import { getProductBySlug } from "@zkart/core/catalog-repo";
import { ProductDetailStudio } from "@/components/storefront/product-detail-studio";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }
  return <ProductDetailStudio product={product} />;
}
