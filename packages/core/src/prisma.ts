import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../../generated/client";
import {
  createFirestorePrismaClient,
  isFirebaseConfigured,
} from "./firestore-db";

function findRepoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(dir, "prisma", "schema.prisma"))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

dotenv.config({ path: path.join(findRepoRoot(), ".env") });

const BOOTSTRAP_DDL = `
CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "clerkUserId" TEXT,
  "email" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "avatarUrl" TEXT,
  "passwordHash" TEXT,
  "role" TEXT NOT NULL DEFAULT 'customer',
  "preferredLocale" TEXT NOT NULL DEFAULT 'en-US',
  "preferredCurrency" TEXT NOT NULL DEFAULT 'USD',
  "loyaltyPoints" INTEGER NOT NULL DEFAULT 0,
  "phone" TEXT NOT NULL DEFAULT '',
  "company" TEXT NOT NULL DEFAULT '',
  "crmStage" TEXT NOT NULL DEFAULT 'active',
  "crmOwner" TEXT NOT NULL DEFAULT 'Elena Vance',
  "crmTags" TEXT NOT NULL DEFAULT '',
  "crmNotes" TEXT NOT NULL DEFAULT '',
  "lastContactAt" DATETIME,
  "addressesJson" TEXT NOT NULL DEFAULT '[]',
  "paymentMethodsJson" TEXT NOT NULL DEFAULT '[]',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "User_clerkUserId_key" ON "User"("clerkUserId");
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

CREATE TABLE IF NOT EXISTS "Product" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "subtitle" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "audience" TEXT NOT NULL DEFAULT 'unisex',
  "collectionTag" TEXT NOT NULL DEFAULT 'studio-core',
  "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
  "hsCode" TEXT NOT NULL,
  "originCountry" TEXT NOT NULL,
  "weightGrams" INTEGER NOT NULL,
  "priceUsdCents" INTEGER NOT NULL,
  "compareAtUsdCents" INTEGER,
  "imagesJson" TEXT NOT NULL DEFAULT '[]',
  "tagsJson" TEXT NOT NULL DEFAULT '[]',
  "rating" REAL NOT NULL DEFAULT 4.8,
  "reviewCount" INTEGER NOT NULL DEFAULT 0,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "has3D" BOOLEAN NOT NULL DEFAULT true,
  "hasAR" BOOLEAN NOT NULL DEFAULT true,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "threeDJson" TEXT NOT NULL,
  "stockByHubJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "Product_slug_key" ON "Product"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Product_sku_key" ON "Product"("sku");

CREATE TABLE IF NOT EXISTS "Order" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderNumber" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "customerEmail" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "shippingAddressJson" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "currency" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'paid',
  "subtotalUsdCents" INTEGER NOT NULL,
  "shippingUsdCents" INTEGER NOT NULL,
  "taxUsdCents" INTEGER NOT NULL,
  "dutyUsdCents" INTEGER NOT NULL,
  "totalUsdCents" INTEGER NOT NULL,
  "displayTotalFormatted" TEXT NOT NULL,
  "carrier" TEXT NOT NULL,
  "trackingNumber" TEXT NOT NULL,
  "paymentProvider" TEXT NOT NULL,
  "paymentMethod" TEXT NOT NULL,
  "paymentIntentId" TEXT NOT NULL,
  "itemsJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "Order_orderNumber_key" ON "Order"("orderNumber");

CREATE TABLE IF NOT EXISTS "LedgerEntry" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL,
  "entryType" TEXT NOT NULL,
  "account" TEXT NOT NULL,
  "amountUsdCents" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ReturnRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "rmaNumber" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "customerEmail" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "resolution" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'approved',
  "refundUsdCents" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "ReturnRequest_rmaNumber_key" ON "ReturnRequest"("rmaNumber");

CREATE TABLE IF NOT EXISTS "WebhookEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "provider" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "externalId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'processed',
  "payloadSummary" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "actorEmail" TEXT NOT NULL,
  "actorRole" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resource" TEXT NOT NULL,
  "detail" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CustomerTelemetry" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sessionId" TEXT NOT NULL,
  "customerEmail" TEXT,
  "eventType" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "productSlug" TEXT,
  "productTitle" TEXT,
  "category" TEXT,
  "audience" TEXT,
  "finishName" TEXT,
  "scrollDepth" INTEGER NOT NULL DEFAULT 0,
  "dwellSeconds" INTEGER NOT NULL DEFAULT 0,
  "locale" TEXT NOT NULL DEFAULT 'en-US',
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "deviceType" TEXT NOT NULL DEFAULT 'desktop',
  "metadataJson" TEXT NOT NULL DEFAULT '{}',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "imageUrl" TEXT NOT NULL DEFAULT '',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "Category_name_key" ON "Category"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "Category_slug_key" ON "Category"("slug");

CREATE TABLE IF NOT EXISTS "StoreMenuItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "label" TEXT NOT NULL,
  "href" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "openInNewTab" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "PaymentGatewayConfig" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'razorpay',
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "mode" TEXT NOT NULL DEFAULT 'test',
  "keyId" TEXT NOT NULL DEFAULT '',
  "keySecret" TEXT NOT NULL DEFAULT '',
  "webhookSecret" TEXT NOT NULL DEFAULT '',
  "merchantName" TEXT NOT NULL DEFAULT 'Zkart',
  "themeColor" TEXT NOT NULL DEFAULT '#2563eb',
  "enableCard" BOOLEAN NOT NULL DEFAULT true,
  "enableUpi" BOOLEAN NOT NULL DEFAULT true,
  "enableCod" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" DATETIME NOT NULL
);
`;

function resolveSqliteUrl(): string {
  const isServerless = Boolean(
    process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
  const raw = process.env.DATABASE_URL ?? "file:./dev.db";

  if (isServerless && (raw.startsWith("file:./") || raw.startsWith("file:.\\"))) {
    return "file:/tmp/zkart.db";
  }

  if (raw.startsWith("file:./") || raw.startsWith("file:.\\")) {
    const rel = raw.slice("file:".length);
    return `file:${path.resolve(findRepoRoot(), rel)}`;
  }
  return raw;
}

function ensureSqliteSchema(url: string): void {
  if (!url.startsWith("file:")) return;
  const filePath = url.slice("file:".length);
  const rawDb = new Database(filePath);
  try {
    const exists = rawDb
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='Product'",
      )
      .get();
    if (!exists) {
      rawDb.exec(BOOTSTRAP_DDL);
      return;
    }
    const cols = rawDb
      .prepare("PRAGMA table_info('Product')")
      .all() as Array<{ name: string }>;
    const colNames = new Set(cols.map((c) => c.name));
    if (!colNames.has("compareAtUsdCents")) {
      rawDb.exec('ALTER TABLE "Product" ADD COLUMN "compareAtUsdCents" INTEGER;');
    }
    if (!colNames.has("imagesJson")) {
      rawDb.exec(`ALTER TABLE "Product" ADD COLUMN "imagesJson" TEXT NOT NULL DEFAULT '[]';`);
    }
    if (!colNames.has("tagsJson")) {
      rawDb.exec(`ALTER TABLE "Product" ADD COLUMN "tagsJson" TEXT NOT NULL DEFAULT '[]';`);
    }
    rawDb.exec(`
      CREATE TABLE IF NOT EXISTS "Category" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "slug" TEXT NOT NULL,
        "description" TEXT NOT NULL DEFAULT '',
        "imageUrl" TEXT NOT NULL DEFAULT '',
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "Category_name_key" ON "Category"("name");
      CREATE UNIQUE INDEX IF NOT EXISTS "Category_slug_key" ON "Category"("slug");
      CREATE TABLE IF NOT EXISTS "StoreMenuItem" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "label" TEXT NOT NULL,
        "href" TEXT NOT NULL,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "isVisible" BOOLEAN NOT NULL DEFAULT true,
        "openInNewTab" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL
      );
      CREATE TABLE IF NOT EXISTS "PaymentGatewayConfig" (
        "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'razorpay',
        "enabled" BOOLEAN NOT NULL DEFAULT true,
        "mode" TEXT NOT NULL DEFAULT 'test',
        "keyId" TEXT NOT NULL DEFAULT '',
        "keySecret" TEXT NOT NULL DEFAULT '',
        "webhookSecret" TEXT NOT NULL DEFAULT '',
        "merchantName" TEXT NOT NULL DEFAULT 'Zkart',
        "themeColor" TEXT NOT NULL DEFAULT '#2563eb',
        "enableCard" BOOLEAN NOT NULL DEFAULT true,
        "enableUpi" BOOLEAN NOT NULL DEFAULT true,
        "enableCod" BOOLEAN NOT NULL DEFAULT true,
        "updatedAt" DATETIME NOT NULL
      );
    `);
  } finally {
    rawDb.close();
  }
}

export const ACTIVE_DB_BACKEND = isFirebaseConfigured()
  ? "firebase-firestore"
  : "sqlite-fallback";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient(): PrismaClient {
  if (isFirebaseConfigured()) {
    return createFirestorePrismaClient();
  }
  const url = resolveSqliteUrl();
  ensureSqliteSchema(url);
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
