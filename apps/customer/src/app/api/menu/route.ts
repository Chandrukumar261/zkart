import { NextResponse } from "next/server";
import { listStoreMenuItems } from "@zkart/core/catalog-repo";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await listStoreMenuItems();
  return NextResponse.json(items);
}
