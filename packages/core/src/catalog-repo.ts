import { prisma } from "./prisma";
import { SEED_PRODUCTS } from "./seed-data";
import type {
  Product3DConfig,
  ProductAudience,
  ProductDTO,
} from "./catalog-types";

let seedPromise: Promise<void> | null = null;

function mapRowToProduct(row: {
  id: string;
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  audience: string;
  collectionTag: string;
  isNewArrival: boolean;
  hsCode: string;
  originCountry: string;
  weightGrams: number;
  priceUsdCents: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  has3D: boolean;
  hasAR: boolean;
  isArchived: boolean;
  threeDJson: string;
  stockByHubJson: string;
  updatedAt: Date;
}): ProductDTO {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category,
    audience: (row.audience as ProductAudience) ?? "unisex",
    collectionTag: row.collectionTag ?? "studio-core",
    isNewArrival: row.isNewArrival ?? false,
    hsCode: row.hsCode,
    originCountry: row.originCountry,
    weightGrams: row.weightGrams,
    priceUsdCents: row.priceUsdCents,
    rating: row.rating,
    reviewCount: row.reviewCount,
    isFeatured: row.isFeatured,
    has3D: row.has3D,
    hasAR: row.hasAR,
    isArchived: row.isArchived,
    threeD: JSON.parse(row.threeDJson) as Product3DConfig,
    stockByHub: JSON.parse(row.stockByHubJson) as Record<string, number>,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    for (const item of SEED_PRODUCTS) {
      await prisma.product.upsert({
        where: { sku: item.sku },
        update: {
          audience: item.audience ?? "unisex",
          collectionTag: item.collectionTag ?? "studio-core",
          isNewArrival: item.isNewArrival ?? false,
        },
        create: {
          slug: item.slug,
          sku: item.sku,
          title: item.title,
          subtitle: item.subtitle,
          description: item.description,
          category: item.category,
          audience: item.audience ?? "unisex",
          collectionTag: item.collectionTag ?? "studio-core",
          isNewArrival: item.isNewArrival ?? false,
          hsCode: item.hsCode,
          originCountry: item.originCountry,
          weightGrams: item.weightGrams,
          priceUsdCents: item.priceUsdCents,
          rating: item.rating,
          reviewCount: item.reviewCount,
          isFeatured: item.isFeatured,
          has3D: item.has3D,
          hasAR: item.hasAR,
          threeDJson: JSON.stringify(item.threeD),
          stockByHubJson: JSON.stringify(item.stockByHub),
        },
      });
    }

    const demoCustomer = await prisma.user.findUnique({
      where: { email: "alex.rivera@zkart.global" },
    });
    if (demoCustomer && demoCustomer.paymentMethodsJson === "[]") {
      await prisma.user.update({
        where: { email: "alex.rivera@zkart.global" },
        data: {
          paymentMethodsJson: JSON.stringify([
            {
              id: "pm_visa_4242",
              brand: "Visa",
              last4: "4242",
              expiry: "09/28",
              label: "Global Travel Corporate",
              isDefault: true,
            },
            {
              id: "pm_apple_pay",
              brand: "Apple Pay",
              last4: "Link",
              expiry: "Verified",
              label: "Express Biometric Wallet",
              isDefault: false,
            },
          ]),
        },
      });
    }

    const userCount = await prisma.user.count();
    if (userCount === 0) {
      await prisma.user.createMany({
        data: [
          {
            id: "usr_demo_global_01",
            email: "alex.rivera@zkart.global",
            fullName: "Alex Rivera",
            role: "customer",
            preferredLocale: "en-US",
            preferredCurrency: "USD",
            loyaltyPoints: 1420,
            addressesJson: JSON.stringify([
              {
                id: "addr_us_01",
                label: "San Francisco Studio",
                recipient: "Alex Rivera",
                line1: "548 Market Street, Suite 41200",
                city: "San Francisco",
                postalCode: "94104",
                country: "United States",
                isDefault: true,
              },
              {
                id: "addr_eu_02",
                label: "Berlin Residence",
                recipient: "Alex Rivera",
                line1: "Torstraße 112",
                city: "Berlin",
                postalCode: "10119",
                country: "Germany",
                isDefault: false,
              },
            ]),
          },
          {
            id: "usr_admin_ops_01",
            email: "ops.lead@zkart.global",
            fullName: "Elena Vance",
            role: "org:admin",
            preferredLocale: "en-US",
            preferredCurrency: "USD",
            loyaltyPoints: 0,
            addressesJson: "[]",
          },
        ],
      });
    }

    const orderCount = await prisma.order.count();
    if (orderCount === 0) {
      const ord1 = await prisma.order.create({
        data: {
          orderNumber: "ZKT-2026-1041",
          userId: "usr_demo_global_01",
          customerEmail: "alex.rivera@zkart.global",
          customerName: "Alex Rivera",
          shippingAddressJson: JSON.stringify({
            line1: "548 Market Street, Suite 41200",
            city: "San Francisco",
            postalCode: "94104",
            country: "United States",
          }),
          locale: "en-US",
          currency: "USD",
          status: "delivered",
          subtotalUsdCents: 38900,
          shippingUsdCents: 2800,
          taxUsdCents: 3209,
          dutyUsdCents: 0,
          totalUsdCents: 44909,
          displayTotalFormatted: "$449.09",
          carrier: "DHL Express Worldwide",
          trackingNumber: "DHL-9941827364",
          paymentProvider: "stripe",
          paymentMethod: "stripe_card",
          paymentIntentId: "pi_zkart_seed_1041",
          itemsJson: JSON.stringify([
            {
              sku: "ZKT-AUD-001-GRP",
              title: "Aether Studio Reference Headphones",
              finishName: "Anodized Graphite",
              quantity: 1,
              unitPriceUsdCents: 38900,
            },
          ]),
        },
      });

      const ord2 = await prisma.order.create({
        data: {
          orderNumber: "ZKT-2026-1042",
          userId: "usr_demo_global_01",
          customerEmail: "alex.rivera@zkart.global",
          customerName: "Alex Rivera",
          shippingAddressJson: JSON.stringify({
            line1: "Torstraße 112",
            city: "Berlin",
            postalCode: "10119",
            country: "Germany",
          }),
          locale: "de-DE",
          currency: "EUR",
          status: "customs_cleared",
          subtotalUsdCents: 26500,
          shippingUsdCents: 4060,
          taxUsdCents: 5035,
          dutyUsdCents: 928,
          totalUsdCents: 36523,
          displayTotalFormatted: "336,01 €",
          carrier: "DHL Express Worldwide",
          trackingNumber: "DHL-9941828102",
          paymentProvider: "stripe",
          paymentMethod: "klarna",
          paymentIntentId: "pi_zkart_seed_1042",
          itemsJson: JSON.stringify([
            {
              sku: "ZKT-LGT-002-OBS",
              title: "Solis Counterbalance Task Lamp",
              finishName: "Matte Obsidian",
              quantity: 1,
              unitPriceUsdCents: 26500,
            },
          ]),
        },
      });

      await prisma.ledgerEntry.createMany({
        data: [
          {
            orderId: ord1.id,
            entryType: "debit",
            account: "psp_clearing:stripe",
            amountUsdCents: 44909,
            currency: "USD",
            reference: "pi_zkart_seed_1041",
          },
          {
            orderId: ord1.id,
            entryType: "credit",
            account: "revenue:merchandise",
            amountUsdCents: 41700,
            currency: "USD",
            reference: "ZKT-2026-1041",
          },
          {
            orderId: ord1.id,
            entryType: "credit",
            account: "liability:tax_vat",
            amountUsdCents: 3209,
            currency: "USD",
            reference: "ZKT-2026-1041",
          },
          {
            orderId: ord2.id,
            entryType: "debit",
            account: "psp_clearing:stripe_klarna",
            amountUsdCents: 36523,
            currency: "EUR",
            reference: "pi_zkart_seed_1042",
          },
          {
            orderId: ord2.id,
            entryType: "credit",
            account: "revenue:merchandise",
            amountUsdCents: 30560,
            currency: "EUR",
            reference: "ZKT-2026-1042",
          },
          {
            orderId: ord2.id,
            entryType: "credit",
            account: "liability:tax_duty",
            amountUsdCents: 5963,
            currency: "EUR",
            reference: "ZKT-2026-1042",
          },
        ],
      });
    }

    const returnCount = await prisma.returnRequest.count();
    if (returnCount === 0) {
      await prisma.returnRequest.create({
        data: {
          rmaNumber: "RMA-2026-209",
          orderNumber: "ZKT-2026-1041",
          customerEmail: "alex.rivera@zkart.global",
          reason: "Prefer Brushed Titanium finish over Anodized Graphite",
          resolution: "Exchange for ZKT-AUD-001-TIT",
          status: "label_issued",
          refundUsdCents: 0,
        },
      });
    }

    const webhookCount = await prisma.webhookEvent.count();
    if (webhookCount === 0) {
      await prisma.webhookEvent.createMany({
        data: [
          {
            provider: "stripe",
            eventType: "payment_intent.succeeded",
            externalId: "evt_3QSeedStripe001",
            status: "processed",
            payloadSummary: "Settled $449.09 USD for order ZKT-2026-1041",
          },
          {
            provider: "dhl_express",
            eventType: "shipment.customs_cleared",
            externalId: "dhl_evt_9941828102",
            status: "processed",
            payloadSummary: "EU-Central Frankfurt hub cleared HS 9405.21.80",
          },
          {
            provider: "clerk",
            eventType: "organizationMembership.updated",
            externalId: "svix_clerk_org_01",
            status: "processed",
            payloadSummary: "Synced org:admin role for ops.lead@zkart.global",
          },
        ],
      });
    }

    const auditCount = await prisma.auditLog.count();
    if (auditCount === 0) {
      await prisma.auditLog.createMany({
        data: [
          {
            actorEmail: "ops.lead@zkart.global",
            actorRole: "org:admin",
            action: "products:publish",
            resource: "ZKT-AUD-001",
            detail: "Published Aether Studio Reference Headphones with 3 Draco PBR finishes",
          },
          {
            actorEmail: "ops.lead@zkart.global",
            actorRole: "org:admin",
            action: "orders:update_status",
            resource: "ZKT-2026-1042",
            detail: "Advanced fulfillment milestone to customs_cleared (EU-Central)",
          },
        ],
      });
    }

    const telemetryCount = await prisma.customerTelemetry.count();
    if (telemetryCount === 0) {
      await prisma.customerTelemetry.createMany({
        data: [
          {
            sessionId: "sess_us_891a",
            customerEmail: "alex.rivera@zkart.global",
            eventType: "3d_finish_swap",
            path: "/products/vortex-carbon-chrono-mens",
            productSlug: "vortex-carbon-chrono-mens",
            productTitle: "Vortex Forged Carbon Chronograph",
            category: "Timepieces",
            audience: "mens",
            finishName: "Cobalt Carbon",
            scrollDepth: 88,
            dwellSeconds: 74,
            locale: "en-US",
            currency: "USD",
            deviceType: "desktop",
            metadataJson: JSON.stringify({ hotspot: "Forged Carbon Case", mode: "exploded" }),
          },
          {
            sessionId: "sess_fr_304c",
            customerEmail: "claire.dubois@atelier.fr",
            eventType: "add_to_bag",
            path: "/products/lumiere-rose-gold-headphones-womens",
            productSlug: "lumiere-rose-gold-headphones-womens",
            productTitle: "Lumiere Rose-Gold Acoustic Edition",
            category: "Audio",
            audience: "womens",
            finishName: "Champagne Rose Gold",
            scrollDepth: 95,
            dwellSeconds: 112,
            locale: "fr-FR",
            currency: "EUR",
            deviceType: "mobile",
            metadataJson: JSON.stringify({ utm_source: "instagram_reels", ad_group: "womens_atelier_q4" }),
          },
          {
            sessionId: "sess_jp_119b",
            customerEmail: null,
            eventType: "3d_hotspot_click",
            path: "/products/aura-pearl-ceramic-watch-womens",
            productSlug: "aura-pearl-ceramic-watch-womens",
            productTitle: "Aura Pearl Ceramic Petite GMT",
            category: "Timepieces",
            audience: "womens",
            finishName: "Pearl Ceramic / Rose",
            scrollDepth: 72,
            dwellSeconds: 58,
            locale: "ja-JP",
            currency: "JPY",
            deviceType: "mobile",
            metadataJson: JSON.stringify({ hotspot: "Sintered Ceramic Bezel", utm_source: "google_shopping" }),
          },
          {
            sessionId: "sess_in_772k",
            customerEmail: "arjun.mehta@studio.in",
            eventType: "collection_view",
            path: "/collections/mens",
            category: "Timepieces",
            audience: "mens",
            scrollDepth: 65,
            dwellSeconds: 43,
            locale: "en-IN",
            currency: "INR",
            deviceType: "desktop",
            metadataJson: JSON.stringify({ utm_source: "youtube_tech", campaign: "mens_titanium_drop" }),
          },
          {
            sessionId: "sess_gb_552m",
            customerEmail: null,
            eventType: "page_scroll_depth",
            path: "/collections/new-arrivals",
            category: "Audio",
            audience: "womens",
            scrollDepth: 100,
            dwellSeconds: 91,
            locale: "en-GB",
            currency: "GBP",
            deviceType: "desktop",
            metadataJson: JSON.stringify({ utm_source: "meta_lookalike", ar_preview_opened: true }),
          },
        ],
      });
    }

    const crmSeeds = [
      {
        email: "alex.rivera@zkart.global",
        fullName: "Alex Rivera",
        phone: "+1 (415) 555-0194",
        company: "Rivera Industrial Design",
        crmStage: "vip",
        crmOwner: "Elena Vance",
        crmTags: "Repeat Buyer, Audio, Lighting",
        crmNotes: "High-value repeat customer across US and EU hubs. Prefers Brushed Titanium finish.",
        preferredLocale: "en-US",
        preferredCurrency: "USD",
        loyaltyPoints: 1420,
      },
      {
        email: "maya.lin@atelier.co",
        fullName: "Maya Lin",
        phone: "+81 3-5550-0142",
        company: "Atelier Tokyo",
        crmStage: "active",
        crmOwner: "Elena Vance",
        crmTags: "Women's Collection, Ceramic",
        crmNotes: "Viewed Pearl Ceramic watch bezel in Tokyo store currency (JPY). Follow up with New Arrivals invite.",
        preferredLocale: "ja-JP",
        preferredCurrency: "JPY",
        loyaltyPoints: 680,
      },
      {
        email: "arjun.mehta@studio.in",
        fullName: "Arjun Mehta",
        phone: "+91 22-5550-0188",
        company: "Mehta Architecture",
        crmStage: "lead",
        crmOwner: "Elena Vance",
        crmTags: "Men's Collection, Timepieces",
        crmNotes: "Engaged with Men's Titanium drop via YouTube campaign. Ready for B2B quote.",
        preferredLocale: "en-IN",
        preferredCurrency: "INR",
        loyaltyPoints: 250,
      },
      {
        email: "sofia.muller@studio-eu.de",
        fullName: "Sofia Müller",
        phone: "+49 30-5550-0115",
        company: "Bauhaus Living Berlin",
        crmStage: "at_risk",
        crmOwner: "Elena Vance",
        crmTags: "EU-Central, Workspace",
        crmNotes: "Requested finish exchange update on workspace lamp; schedule follow-up outreach.",
        preferredLocale: "de-DE",
        preferredCurrency: "EUR",
        loyaltyPoints: 910,
      },
    ];

    for (const crm of crmSeeds) {
      const existing = await prisma.user.findUnique({ where: { email: crm.email } });
      if (!existing) {
        await prisma.user.create({
          data: {
            email: crm.email,
            fullName: crm.fullName,
            role: "customer",
            phone: crm.phone,
            company: crm.company,
            crmStage: crm.crmStage,
            crmOwner: crm.crmOwner,
            crmTags: crm.crmTags,
            crmNotes: crm.crmNotes,
            preferredLocale: crm.preferredLocale,
            preferredCurrency: crm.preferredCurrency,
            loyaltyPoints: crm.loyaltyPoints,
            lastContactAt: new Date(),
          },
        });
      } else if (!existing.crmNotes) {
        await prisma.user.update({
          where: { email: crm.email },
          data: {
            phone: crm.phone,
            company: crm.company,
            crmStage: crm.crmStage,
            crmOwner: crm.crmOwner,
            crmTags: crm.crmTags,
            crmNotes: crm.crmNotes,
            lastContactAt: existing.lastContactAt ?? new Date(),
          },
        });
      }
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}

export async function listProducts(options?: {
  includeArchived?: boolean;
}): Promise<ProductDTO[]> {
  await ensureSeeded();
  const rows = await prisma.product.findMany({
    where: options?.includeArchived ? undefined : { isArchived: false },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "asc" }],
  });
  return rows.map(mapRowToProduct);
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  await ensureSeeded();
  const row = await prisma.product.findUnique({ where: { slug } });
  if (!row || row.isArchived) return null;
  return mapRowToProduct(row);
}
