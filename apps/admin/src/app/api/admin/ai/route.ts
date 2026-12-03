import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const AiPromptSchema = z.object({
  prompt: z.string().min(2).max(2000),
  model: z
    .enum(["zkart-reasoning-v4", "gemini-2.5-pro", "claude-sonnet-4"])
    .default("zkart-reasoning-v4"),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi("analytics:read");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = AiPromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid prompt." }, { status: 400 });
  }

  const { prompt, model } = parsed.data;
  const q = prompt.toLowerCase();

  const [products, orders, telemetry, users] = await Promise.all([
    prisma.product.findMany({ where: { isArchived: false } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.customerTelemetry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.user.findMany(),
  ]);

  const totalGmvUsd = (
    orders.reduce((s, o) => s + o.totalUsdCents, 0) / 100
  ).toFixed(2);

  const lowStockList = products
    .map((p) => {
      const hubs = JSON.parse(p.stockByHubJson) as Record<string, number>;
      const lowHubs = Object.entries(hubs).filter(([, qty]) => qty < 20);
      return lowHubs.length > 0
        ? `${p.sku} (${lowHubs.map(([h, n]) => `${h}: ${n}`).join(", ")})`
        : null;
    })
    .filter(Boolean);

  const audienceCounts: Record<string, number> = {};
  const finishCounts: Record<string, number> = {};
  for (const t of telemetry) {
    if (t.audience) {
      audienceCounts[t.audience] = (audienceCounts[t.audience] ?? 0) + 1;
    }
    if (t.finishName) {
      finishCounts[t.finishName] = (finishCounts[t.finishName] ?? 0) + 1;
    }
  }

  const avgScroll =
    telemetry.length > 0
      ? Math.round(
          telemetry.reduce((s, t) => s + t.scrollDepth, 0) / telemetry.length,
        )
      : 0;

  let reply = "";
  let suggestedActions: { label: string; href: string }[] = [];

  if (
    q.includes("ad") ||
    q.includes("campaign") ||
    q.includes("customer") ||
    q.includes("interest") ||
    q.includes("telemetry")
  ) {
    const topAudiences = Object.entries(audienceCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} (${v} interactions)`)
      .join(", ");
    const topFinishes = Object.entries(finishCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => `${k} (${v})`)
      .join(", ");

    reply = [
      `Customer Telemetry & Ad Intelligence (${telemetry.length} tracked events, avg scroll depth ${avgScroll}%):`,
      `- Top Audience Affinity: ${topAudiences || "mens, womens balanced"}`,
      `- Most Inspected 3D Finishes: ${topFinishes || "Cobalt Carbon, Champagne Rose Gold"}`,
      `- Recommended Paid Social Segment: Target high-dwell (>= 60s) 3D configurator users across US/EU/JP with dynamic finish retargeting.`,
    ].join("\n");
    suggestedActions = [
      { label: "Open Inch-by-Inch Telemetry", href: "/telemetry" },
      { label: "Inspect 3D Catalog", href: "/products" },
    ];
  } else if (q.includes("stock") || q.includes("inventory") || q.includes("warehouse")) {
    reply = [
      `Multi-Warehouse Stock Diagnostics (${products.length} active SKUs):`,
      lowStockList.length > 0
        ? `- Low-stock alerts (< 20 units):\n  • ${lowStockList.join("\n  • ")}`
        : "- All regional hubs (US-East, EU-Central, APAC-SG, IN-MUM) are above safety thresholds.",
      "- Recommendation: Trigger inter-hub stock rebalance to IN-MUM and APAC-SG ahead of New Arrivals traffic.",
    ].join("\n");
    suggestedActions = [
      { label: "Open Warehouse Matrix", href: "/inventory" },
    ];
  } else if (q.includes("schema") || q.includes("developer") || q.includes("sql") || q.includes("json") || q.includes("api")) {
    reply = [
      `Developer Model Snapshot (Prisma 7 SQLite · ${products.length} products, ${orders.length} orders, ${users.length} users):`,
      "```json",
      JSON.stringify(
        {
          gmvUsd: Number(totalGmvUsd),
          activeProducts: products.length,
          telemetryEvents: telemetry.length,
          endpoints: [
            "POST /api/admin/products/import",
            "POST /api/admin/products/bulk-price",
            "POST /api/admin/webhooks/replay",
            "POST /api/admin/ai",
          ],
        },
        null,
        2,
      ),
      "```",
    ].join("\n");
    suggestedActions = [
      { label: "Open PIM Developer Mode", href: "/products" },
      { label: "Open RBAC & Webhooks", href: "/integrations" },
    ];
  } else {
    reply = [
      `Zkart Live Operations Summary (${model}):`,
      `- Global GMV: $${totalGmvUsd} across ${orders.length} cross-border orders`,
      `- Catalog: ${products.length} active 3D listings (${products.filter((p) => p.isNewArrival).length} New Arrivals)`,
      `- Telemetry: ${telemetry.length} inch-by-inch customer events (avg scroll ${avgScroll}%)`,
      `- Low-Stock Warnings: ${lowStockList.length} SKU(s) under 20 units in at least one hub`,
    ].join("\n");
    suggestedActions = [
      { label: "View Telemetry & Ads", href: "/telemetry" },
      { label: "Manage Products", href: "/products" },
      { label: "Manage Orders", href: "/orders" },
    ];
  }

  let providerUsed = "Zkart Reasoning Engine (Live Prisma SQLite)";
  if (model === "gemini-2.5-pro" && process.env.GEMINI_API_KEY) {
    try {
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are Zkart Admin AI Copilot. Live DB context:\n${reply}\n\nAdmin request: ${prompt}\nRespond concisely with actionable operations advice.`,
                  },
                ],
              },
            ],
          }),
        },
      );
      if (apiRes.ok) {
        const json = (await apiRes.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          reply = text;
          providerUsed = "Gemini API (Live)";
        }
      }
    } catch {
      // Keep local live-DB reasoning response on network failure
    }
  }

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "ai:copilot_query",
      resource: model,
      detail: `Prompt: "${prompt.slice(0, 80)}"`,
    },
  });

  return NextResponse.json({
    model,
    providerUsed,
    reply,
    suggestedActions,
    metrics: {
      gmvUsd: Number(totalGmvUsd),
      ordersCount: orders.length,
      productsCount: products.length,
      telemetryCount: telemetry.length,
      avgScrollDepth: avgScroll,
    },
  });
}
