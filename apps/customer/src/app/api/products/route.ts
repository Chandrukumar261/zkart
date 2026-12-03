import { NextResponse } from "next/server";
import { listProducts } from "@zkart/core/catalog-repo";

export async function GET() {
  const products = await listProducts({ includeArchived: false });
  return NextResponse.json(products);
}
