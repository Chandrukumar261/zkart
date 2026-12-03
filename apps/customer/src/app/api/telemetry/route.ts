import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";

const TelemetryEventSchema = z.object({
  sessionId: z.string().min(4).max(80),
  customerEmail: z.string().email().optional().nullable(),
  eventType: z.string().min(2).max(60),
  path: z.string().min(1).max(240),
  productSlug: z.string().max(120).optional().nullable(),
  productTitle: z.string().max(160).optional().nullable(),
  category: z.string().max(80).optional().nullable(),
  audience: z.string().max(40).optional().nullable(),
  finishName: z.string().max(80).optional().nullable(),
  scrollDepth: z.number().int().min(0).max(100).default(0),
  dwellSeconds: z.number().int().min(0).max(86400).default(0),
  locale: z.string().max(16).default("en-US"),
  currency: z.string().max(8).default("USD"),
  deviceType: z.string().max(24).default("desktop"),
  metadata: z.record(z.unknown()).optional(),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = TelemetryEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const d = parsed.data;
    await prisma.customerTelemetry.create({
      data: {
        sessionId: d.sessionId,
        customerEmail: d.customerEmail ?? null,
        eventType: d.eventType,
        path: d.path,
        productSlug: d.productSlug ?? null,
        productTitle: d.productTitle ?? null,
        category: d.category ?? null,
        audience: d.audience ?? null,
        finishName: d.finishName ?? null,
        scrollDepth: d.scrollDepth,
        dwellSeconds: d.dwellSeconds,
        locale: d.locale,
        currency: d.currency,
        deviceType: d.deviceType,
        metadataJson: JSON.stringify(d.metadata ?? {}),
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
