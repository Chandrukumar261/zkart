import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import {
  getPublicRazorpaySettings,
  getRazorpayConfig,
  testRazorpayCredentials,
} from "@zkart/core/payment-gateway";
import { requireAdminApi } from "@/lib/admin-auth";

const UpdateGatewaySchema = z.object({
  enabled: z.boolean().optional(),
  mode: z.enum(["test", "live"]).optional(),
  keyId: z.string().max(120).optional(),
  keySecret: z.string().max(200).optional(),
  webhookSecret: z.string().max(200).optional(),
  clearKeySecret: z.boolean().optional(),
  clearWebhookSecret: z.boolean().optional(),
  merchantName: z.string().min(1).max(60).optional(),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  enableCard: z.boolean().optional(),
  enableUpi: z.boolean().optional(),
  enableCod: z.boolean().optional(),
});

const TestGatewaySchema = z.object({
  keyId: z.string().optional(),
  keySecret: z.string().optional(),
});

export async function GET() {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  const settings = await getPublicRazorpaySettings();
  return NextResponse.json({
    ...settings,
    webhookUrl: "https://zkarts.in/api/webhooks/razorpay",
  });
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi("integrations:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = UpdateGatewaySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid Razorpay gateway settings" },
      { status: 400 },
    );
  }

  const current = await getRazorpayConfig();
  const existingRow = await prisma.paymentGatewayConfig
    .findUnique({ where: { id: "razorpay" } })
    .catch(() => null);

  const nextKeyId =
    parsed.data.keyId !== undefined
      ? parsed.data.keyId.trim()
      : existingRow?.keyId ?? current.keyId;

  const nextKeySecret = parsed.data.clearKeySecret
    ? ""
    : parsed.data.keySecret && parsed.data.keySecret.trim()
      ? parsed.data.keySecret.trim()
      : existingRow?.keySecret ?? "";

  const nextWebhookSecret = parsed.data.clearWebhookSecret
    ? ""
    : parsed.data.webhookSecret && parsed.data.webhookSecret.trim()
      ? parsed.data.webhookSecret.trim()
      : existingRow?.webhookSecret ?? "";

  const nextMode = nextKeyId.startsWith("rzp_live_")
    ? "live"
    : parsed.data.mode ?? current.mode;

  const data = {
    enabled: parsed.data.enabled ?? current.enabled,
    mode: nextMode,
    keyId: nextKeyId,
    keySecret: nextKeySecret,
    webhookSecret: nextWebhookSecret,
    merchantName: parsed.data.merchantName?.trim() ?? current.merchantName,
    themeColor: parsed.data.themeColor ?? current.themeColor,
    enableCard: parsed.data.enableCard ?? current.enableCard,
    enableUpi: parsed.data.enableUpi ?? current.enableUpi,
    enableCod: parsed.data.enableCod ?? current.enableCod,
  };

  await prisma.paymentGatewayConfig.upsert({
    where: { id: "razorpay" },
    update: data,
    create: {
      id: "razorpay",
      ...data,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "payment_gateway:update",
      resource: "razorpay",
      detail: `Updated Razorpay settings (mode=${data.mode}, enabled=${data.enabled}, card=${data.enableCard}, upi=${data.enableUpi}, cod=${data.enableCod})`,
    },
  });

  const safeSettings = await getPublicRazorpaySettings();
  return NextResponse.json({
    ok: true,
    settings: {
      ...safeSettings,
      webhookUrl: "https://zkarts.in/api/webhooks/razorpay",
    },
  });
}

export async function PATCH(request: Request) {
  return PUT(request);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("integrations:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = TestGatewaySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid test payload" },
      { status: 400 },
    );
  }

  const current = await getRazorpayConfig();
  const keyId = parsed.data.keyId?.trim() || current.keyId;
  const keySecret = parsed.data.keySecret?.trim() || current.keySecret;

  const testResult = await testRazorpayCredentials({ keyId, keySecret });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "payment_gateway:test",
      resource: "razorpay",
      detail: `Razorpay API test ${testResult.ok ? "succeeded" : "failed"} (HTTP ${testResult.status})`,
    },
  });

  return NextResponse.json(testResult, {
    status: testResult.ok ? 200 : 400,
  });
}
