import { NextResponse } from "next/server";
import { getPublicRazorpaySettings } from "@zkart/core/payment-gateway";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = await getPublicRazorpaySettings();
  return NextResponse.json({
    razorpayConfigured: cfg.configured,
    mode: cfg.mode,
    merchantName: cfg.merchantName,
    themeColor: cfg.themeColor,
    enableCard: cfg.enableCard,
    enableUpi: cfg.enableUpi,
    enableCod: cfg.enableCod,
  });
}
