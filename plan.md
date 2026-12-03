# Zkart — Global 3D E-Commerce Platform Architecture & Implementation Plan

> **Goal:** Build a production-grade, worldwide e-commerce platform featuring interactive 3D/AR product listings, a full-featured **Customer Portal**, an enterprise **Admin Portal**, **global multi-currency/multi-language commerce**, **multi-provider payment orchestration**, and **advanced logistics, ERP, CRM, and search integrations**.

---

## 1. System Architecture & Tech Stack

### High-Level Architecture

```mermaid
flowchart TD
    User["Global Shoppers & Admins (Web / Mobile / AR)"] --> Edge["CDN & WAF (Cloudflare Edge + R2 3D Assets)"]
    Edge --> WebApp["Storefront & Customer Portal (Next.js App Router)"]
    Edge --> AdminApp["Admin Portal (Next.js / RBAC Console)"]
    WebApp --> API["Core Commerce API (NestJS / TypeScript Modular Monolith)"]
    AdminApp --> API
    API --> DB["PostgreSQL (Primary Relational Store)"]
    API --> Cache["Redis (Sessions, Carts, Rate Limits, BullMQ Queues)"]
    API --> Search["Typesense / Algolia (Multi-Language Search)"]
    API --> Pay["Payment Orchestrator (Stripe, Adyen, PayPal, Razorpay)"]
    API --> AssetWorker["3D Processing Worker (Draco, KTX2, USDZ, Thumbnails)"]
    AssetWorker --> ObjStore["Object Storage (Cloudflare R2 / AWS S3)"]
    API --> Integrations["External Integrations (Shippo/EasyPost, Avalara/Stripe Tax, ERP/CRM, Resend/Twilio)"]
```

### Recommended Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend (Storefront & Portals)** | Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui | Edge SSR/ISR for global SEO, localized routing, and shared component library across Customer & Admin portals. |
| **3D & AR Engine** | Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`) + `<model-viewer>` | Full custom PBR material configurator & hotspot annotations in browser, plus native iOS AR Quick Look (`.usdz`) and Android Scene Viewer. |
| **Backend API & Workers** | NestJS (TypeScript) or Fastify modular API + BullMQ | Strong typing, clean module boundaries (Catalog, Orders, Payments, Logistics, 3D Pipeline), async webhook & 3D processing queues. |
| **Auth & RBAC** | Clerk (`@clerk/nextjs` + `@clerk/backend`) | Global Passkeys, OAuth, MFA, Organizations (`org:*` roles), and metadata tiers (`publicMetadata` / `privateMetadata`) synced via webhooks. |
| **Database & ORM** | PostgreSQL + Prisma ORM 8 (pinned `8.x` CLI & client) | ACID transactions for inventory locking, double-entry payment ledgers, and multi-region pricing schemas (`prisma-orm-setup`). |
| **Cache & Queues** | Redis | Cart state, FX rate caching, distributed inventory locks, webhook retries, and idempotency keys. |
| **3D & Media Storage** | Cloudflare R2 / AWS S3 + CDN | Zero-egress or low-latency global delivery of `.glb`, `.usdz`, KTX2 textures, and HDRI environments. |
| **Search** | Typesense or Algolia | Sub-50ms typo-tolerant, multi-lingual, geo-aware faceted search. |

---

## 2. Global (Worldwide) Commerce Engine

To sell seamlessly across North America, Europe, APAC, LATAM, and MENA:

1. **Multi-Language & Localization (`i18n`)**
   - Locale-prefixed routing (`/en-US`, `/fr-FR`, `/de-DE`, `/ja-JP`, `/ar-AE`) with GeoIP auto-suggestion banner (never forced redirects that break SEO).
   - RTL layout support for Arabic/Hebrew locales.
   - Localized product titles, descriptions, SEO metadata, `hreflang` tags, and localized email/PDF invoice templates.
2. **Multi-Currency & Pricing Engine**
   - Support 135+ display and settlement currencies.
   - Automated hourly FX rate ingestion (Open Exchange Rates / ECB / Stripe FX) stored in Redis + DB snapshots.
   - Regional **Price Books**: allow explicit local pricing (e.g., `€99` instead of raw FX conversion `$107.42`) alongside psychological rounding rules (`.99`, `.00`).
3. **Global Tax, VAT, GST & Landed Cost**
   - Real-time tax calculation via **Stripe Tax** or **Avalara AvaTax** (US state/county tax, EU OSS VAT, UK VAT, India GST, Australia GST).
   - **DDP (Delivered Duty Paid)** vs. **DDU**: compute estimated import duties & customs fees at checkout using product **HS Codes** and country of origin.
4. **Compliance & Privacy**
   - GDPR (EU), UK GDPR, CCPA/CPRA (California), LGPD (Brazil): cookie consent manager, self-service data export, and account anonymization/deletion endpoints.
   - Geo-restrictions per SKU (e.g., region-locked electronics or restricted hazmat shipping).

---

## 3. 3D Model Product Listing & Interactive Studio

### 3D Asset Ingestion & Optimization Pipeline (Automated via BullMQ Worker)
1. **Upload**: Admin uploads master `.glb` / `.gltf` (or `.fbx` / `.obj` converted via Blender CLI / `gltf-transform`).
2. **Validation**: Verify polygon budget, bounding box scale (meters), PBR material validity, and missing textures.
3. **Compression & Variants**:
   - Mesh compression with **Draco** (`gltf-transform draco`).
   - Texture compression with **KTX2 / Basis Universal** (`toktx` / `gltf-transform ktx2`) for fast GPU upload.
   - Generate **LODs (High / Medium / Low)** so mobile devices load `< 2–4 MB` models rapidly.
   - Auto-convert `.glb` -> `.usdz` for iOS Safari **AR Quick Look**.
4. **Fallback Media**: Headless renderer generates 8-angle turntable WebP images and poster thumbnails for non-WebGL crawlers/social cards.

### Storefront 3D Viewer Capabilities
- **Interactive Controls**: Smooth orbit, pinch-to-zoom, pan limits, auto-rotate toggle, reset camera button.
- **Real-Time Variant Configurator**: Clicking color swatches, finishes (matte, brushed metal, leather), or parts dynamically swaps PBR material nodes/textures on the live 3D mesh without reloading the page.
- **Interactive Hotspots**: Clickable 3D pins anchored to mesh coordinates highlighting specs, materials, dimensions (with toggleable AR/3D measurement ruler).
- **Lighting & Environment**: Studio HDRI presets (Daylight, Studio Softbox, Dark Mode) with soft contact shadows.
- **AR "View in Your Space"**: One-tap mobile AR placement using WebXR (Android) and Quick Look (iOS) or QR code handoff from desktop to mobile.
- **Performance Safeguards**: IntersectionObserver lazy-mounting, progressive loading bar over poster image, single shared WebGL context or disposal on unmount.

---

## 4. Customer Portal (`/account` & Storefront)

### Discovery, Cart & Checkout
- **Smart Search & Filters**: Faceted filtering (category, price in local currency, rating, "3D/AR Available", in-stock in user's region).
- **Saved 3D Configurations**: Customers can save custom-configured 3D variants to their Wishlist or share a configuration link (`?config=matte-black-gold`).
- **Persistent Omnichannel Cart**: Synced between guest cookie/localStorage and authenticated DB cart; real-time stock reservation at checkout initiation.
- **Localized Checkout**: Address autocomplete (Google Places / Loqate), shipping speed selector with live carrier quotes, coupon/gift card stacking, duties & taxes breakdown.

### Customer Self-Service Portal
- **Order Timeline & Live Tracking**: Step-by-step fulfillment status (Confirmed -> Packed -> Customs Cleared -> Out for Delivery) powered by carrier webhooks.
- **Invoices & Customs Docs**: On-demand localized PDF tax invoices (with VAT/GST IDs).
- **Self-Service Returns & Exchanges (RMA)**: Eligibility check, reason selection, instant QR code / printable return shipping label, and store-credit vs. original-method refund choice.
- **Wallet & Subscriptions**: Manage tokenized payment methods, view loyalty points/store credit ledger, and manage recurring orders if applicable.
- **Address Book & Support**: Multi-address management (default shipping/billing) and integrated support ticket threads linked to specific orders.

---

## 5. Admin Portal (`/admin`)

### Role-Based Access Control (RBAC via Clerk Organizations)
- Powered by **Clerk Organizations** and Backend API (`@clerk/backend` / `CLERK_SECRET_KEY` server-only):
  - Organization roles (`org:admin`, `org:merchandiser`, `org:warehouse_ops`, `org:finance`, `org:support`) enforced on both Next.js middleware and NestJS API guards.
  - **User Metadata Discipline**: `privateMetadata` for PSP customer IDs (`stripeCustomerId`, `razorpayCustomerId`) and compliance flags; `publicMetadata` for loyalty tier and storefront preferences; Svix-verified Clerk webhooks syncing `user.*` and `organizationMembership.*` to PostgreSQL.

### Core Admin Modules
1. **Executive & Regional Analytics**
   - Real-time GMV (normalized to base currency + local currency breakdown), AOV, conversion funnel, refund/chargeback rates.
   - **3D Engagement Metrics**: 3D viewer interaction rate, AR launch count, and conversion lift of 3D-enabled listings vs. static images.
2. **PIM & 3D Studio Manager**
   - Multi-language product copy editor, SKU matrix (size/color/region availability), HS code & weight/dimensions fields.
   - **Browser-based 3D Inspector**: Upload `.glb`, preview compression metrics, place/edit 3D hotspot coordinates visually, bind SKU variant IDs to specific 3D mesh material names.
3. **Order Management System (OMS)**
   - Unified order queue with fraud risk badges, split-shipment support across warehouses, manual capture/void, partial/full refunds.
   - One-click commercial invoice, packing slip, and carrier label generation.
4. **Multi-Warehouse Inventory & Fulfillment**
   - Stock levels per global hub (e.g., US-East, EU-Central, APAC-SG, IN-MUM) with reserved vs. available counts, low-stock alerts, and inter-warehouse transfer orders.
5. **Promotions, Pricing & CMS**
   - Coupon codes, tiered cart discounts, BOGO, region-targeted banners, and featured 3D product hero sections.
6. **System Health, Audit Logs & Webhooks**
   - Immutable audit trail of every admin action (price change, refund, RBAC change) and live webhook delivery/retry dashboard.

---

## 6. Global Payment Gateway Architecture

### Payment Orchestration Flow

```mermaid
sequenceDiagram
    participant C as Customer Browser
    participant API as Zkart Payment Service
    participant Orch as Orchestrator / Router
    participant PSP as Stripe / Adyen / PayPal / Razorpay
    participant Ledger as Double-Entry Ledger DB

    C->>API: POST /checkout/payment-intent (Order, Currency, Method, IdempotencyKey)
    API->>Orch: Select optimal PSP by Country, Currency & Method
    Orch->>PSP: Create PaymentIntent / Order (with 3DS2 / SCA flags)
    PSP-->>API: client_secret / redirect_url
    API-->>C: Return client_secret (Hosted Elements / Drop-in UI)
    C->>PSP: Confirm Card / Apple Pay / UPI / Klarna (PCI-SAQ-A)
    PSP-->>C: 3DS Challenge (if required) & Auth Result
    PSP->>API: Signed Webhook (payment_intent.succeeded)
    API->>API: Verify Signature + Check Idempotency
    API->>Ledger: Record Credit/Debit Entries + Mark Order Paid
    API-->>C: Real-time Order Confirmation (SSE / WebSocket)
```

### Supported Gateways & Payment Methods
- **Primary Global Gateway — Stripe**:
  - Cards (Visa, Mastercard, Amex, UnionPay), **Apple Pay**, **Google Pay**, **Link**.
  - European & Global Local Methods: **SEPA Direct Debit**, **iDEAL**, **Bancontact**, **Klarna / Afterpay** (BNPL), **Pix** (Brazil), **Alipay / WeChat Pay**.
  - **Stripe Radar** for ML fraud scoring + **3D Secure 2 (SCA)** compliance.
- **PayPal Commerce Platform**: PayPal Wallet & Pay Later (essential for US/EU conversion).
- **Regional Specialist — Razorpay / Adyen**:
  - **Razorpay** for India (**UPI**, RuPay, local NetBanking) to minimize decline rates and FX fees.
  - **Adyen** (optional enterprise tier) for local acquiring and smart payment routing fallback.
- **Security & Financial Integrity**:
  - **PCI-DSS SAQ-A**: Raw PAN/CVV never touches Zkart servers (Stripe Elements / PayPal SDK / Razorpay Checkout).
  - **Idempotency Keys** on all create/capture/refund mutations.
  - **Webhook Dead-Letter Queue (DLQ)** + periodic reconciliation cron comparing PSP settlement reports against Zkart's internal double-entry ledger.

---

## 7. Advanced Integrations

| Domain | Integrations | Purpose |
| :--- | :--- | :--- |
| **Shipping & Customs** | EasyPost / Shippo, DHL Express, FedEx, UPS, Local Couriers | Live multi-carrier rate shopping, label printing, HS-code customs forms, and tracking webhooks. |
| **Tax & Compliance** | Stripe Tax / Avalara AvaTax | Automated sales tax, EU VAT, GST calculation & filing exports. |
| **ERP & Accounting** | NetSuite / SAP / Xero / QuickBooks | Sync confirmed orders, COGS, inventory adjustments, payouts, and refunds. |
| **CRM & Lifecycle Marketing** | HubSpot / Salesforce, Klaviyo / Customer.io | Customer segmentation, abandoned 3D-configurator cart recovery, VIP loyalty triggers. |
| **Communications** | Resend / SendGrid (Email), Twilio / WhatsApp Business API (SMS/WA) | Transactional order updates, 2FA OTPs, and delivery alerts across regions. |
| **Analytics & Monitoring** | PostHog / GA4, Sentry, OpenTelemetry + Grafana | Funnel tracking, 3D viewer telemetry, error tracking, and API latency SLAs. |

---

## 8. Core Database Schema (ERD)

```mermaid
erDiagram
    USER ||--o{ ADDRESS : has
    USER ||--o{ ORDER : places
    USER ||--o{ RETURN_REQUEST : initiates
    PRODUCT ||--o{ PRODUCT_VARIANT : contains
    PRODUCT ||--o{ PRODUCT_3D_ASSET : renders
    PRODUCT_VARIANT ||--o{ INVENTORY_ITEM : stocked_in
    WAREHOUSE ||--o{ INVENTORY_ITEM : holds
    ORDER ||--|{ ORDER_ITEM : includes
    ORDER ||--o{ SHIPMENT : fulfilled_by
    ORDER ||--o{ PAYMENT_TRANSACTION : settled_via
    PAYMENT_TRANSACTION ||--o{ LEDGER_ENTRY : records
    PAYMENT_TRANSACTION ||--o{ REFUND : reverses

    USER {
        uuid id PK
        string clerk_user_id UK
        string email
        string role
        string preferred_locale
        string preferred_currency
    }
    PRODUCT {
        uuid id PK
        string slug
        jsonb localized_content
        string hs_code
        boolean is_active
    }
    PRODUCT_3D_ASSET {
        uuid id PK
        uuid product_id FK
        string glb_url
        string usdz_url
        string poster_url
        jsonb hotspots
        jsonb material_mappings
        string optimization_status
    }
    PRODUCT_VARIANT {
        uuid id PK
        uuid product_id FK
        string sku
        jsonb regional_prices
        int weight_grams
    }
    ORDER {
        uuid id PK
        uuid user_id FK
        string status
        string currency
        bigint total_minor_units
        bigint tax_minor_units
        bigint duty_minor_units
    }
    PAYMENT_TRANSACTION {
        uuid id PK
        uuid order_id FK
        string provider
        string provider_intent_id
        string status
        bigint amount_minor_units
        string currency
    }
```

---

## 9. Frontend Design Direction & UI System (`frontend-design`)

Zkart's UI follows the installed `frontend-design` studio guidelines: let the **interactive 3D object** carry the visual spectacle while keeping typography, layout, and portal chrome quiet, intentional, and free of generic SaaS card clutter.

### Design Token System

- **Color Palette (Gallery Daylight & Graphite Precision)**
  - `--canvas-porcelain: #F7F7F5` — Cool mineral gallery background so PBR shadows, anodized metals, and matte materials read accurately.
  - `--surface-stone: #ECECE8` — Recessed backdrop for the 3D stage, table headers, and secondary drawers.
  - `--ink-carbon: #16181A` — Primary text and crisp hairline structural dividers.
  - `--ink-slate: #5C6268` — Dimensions, regional tax/duty notes, and secondary metadata.
  - `--accent-cobalt: #1D4ED8` — Reserved strictly for primary purchase/checkout actions and active 3D hotspot pins (no decorative gradients).
- **Typography**
  - **Display (`Bricolage Grotesque`)**: Editorial product names and storefront section headings with tight tracking and no mid-headline color/italic gimmicks.
  - **UI & Data (`IBM Plex Sans`)**: Body copy (`< 80ch` measure), Customer Portal order timelines, and Admin OMS tables using `tabular-nums` for prices, FX rates, and SKUs (paired with `Noto Sans` fallbacks for CJK/Arabic RTL locales).
- **Layout Concept & ASCII Wireframes**
  - Storefront product pages pair an open, borderless left-hand 3D stage (62% width) with a left-aligned purchase column (38% width). Customer and Admin portals share a persistent left navigation rail and single-surface workspace without repetitive card boxes.

```text
+-----------------------------------------------------------------------+
| Zkart        Catalog   3D Studio   Orders      [EN / USD v]  [Bag (2)]|
+-----------------------------------------+-----------------------------+
|                                         | Product Title (Display)     |
|        Open 3D PBR Stage (62%)          | $249.00  Est. duties incl.  |
|     [Orbit / Lighting / AR View]        |                             |
|       * Hotspot A   * Hotspot B         | Material: [Matte] [Brushed] |
|                                         | [ Add to bag ]              |
|                                         | Delivery & Specs (< 80ch)   |
+-----------------------------------------+-----------------------------+
```

- **Motion, Restraint & Copywriting Rules**
  - Motion is strictly user-triggered (3D camera fly-to on hotspot click, material swap crossfade, slide-over bag drawer)—no section scroll-fade choreography or hover-lift cards.
  - Sentence-case, active-voice microcopy written from the user's perspective ("Manage notifications", "Download tax invoice", "Issue refund"), keeping the exact action verb consistent from button to confirmation toast.
  - Accessible quality floor: full keyboard navigation, visible focus rings, `prefers-reduced-motion` support, and responsive mobile drawers down to 360px.

---

## 10. Phased Implementation Roadmap

### Phase 1: Foundation & Global Core
- Initialize monorepo (Turborepo or pnpm workspaces: `apps/storefront`, `apps/admin`, `apps/api`, `packages/db`, `packages/ui`, `packages/3d-viewer`).
- Bootstrap PostgreSQL + **Prisma ORM 8** (`packages/db`) per `prisma-orm-setup`: pin published Prisma `8.x` CLI & client, run `prisma orm init --yes --target postgres --authoring psl`, run `prisma skills sync` and load `.agents/skills/prisma-8/SKILL.md`, ensure CLI & runtime SQL adapter connection parity, and verify with a read-only query.
- Set up Redis, **Clerk Auth & Organizations RBAC** (`@clerk/nextjs`, `@clerk/backend`, Svix webhook sync, `privateMetadata` PSP mapping), and `i18n` + multi-currency middleware.
- Implement the `frontend-design` token package (`packages/ui`) with `#F7F7F5`/`#16181A`/`#1D4ED8` CSS variables, `Bricolage Grotesque` + `IBM Plex Sans` typography, and RTL support.
- Configure CI/CD, linting, type-checking, and Cloudflare R2 / S3 buckets.

### Phase 2: Product Catalog (PIM) & 3D Asset Pipeline
- Build Admin PIM CRUD with localized fields, variant matrix, and HS codes.
- Implement BullMQ 3D worker (`gltf-transform` Draco/KTX2 compression, `.usdz` export, headless thumbnail generator).
- Build reusable `<Product3DViewer />` package with React Three Fiber, material/color swapping, hotspot pins, and AR launch button.

### Phase 3: Storefront, Search & Global Checkout
- Integrate Typesense/Algolia search with geo-availability and currency filters.
- Build Customer Cart, Wishlist (including saved 3D configs), and localized Checkout UI.
- Implement Payment Orchestrator (Stripe + PayPal + Razorpay adapters), Stripe Tax/Avalara, signed webhook processors, and double-entry ledger.

### Phase 4: Customer Portal & Admin OMS
- Build Customer Portal: live order timeline, localized PDF invoices, self-service RMA returns, address book, support tickets.
- Build Admin OMS: multi-warehouse inventory allocation, EasyPost/Shippo label & customs generation, refund/dispute handling, 3D analytics dashboard.

### Phase 5: Advanced Integrations, Hardening & Launch
- Connect ERP/Accounting sync (Xero/NetSuite webhooks) and CRM/Lifecycle notifications (Resend + Twilio/WhatsApp).
- Run security & compliance audit (PCI SAQ-A review, OWASP checks, GDPR export/delete verification).
- Performance & load testing (WebGL memory profiling on mobile, checkout load tests, CDN cache hit tuning).

---

## 11. Verification & Quality Gates

- **Automated Tests**:
  - Unit tests (Vitest/Jest) for FX rounding, tax/duty math, inventory reservation locks, and ledger double-entry balance checks.
  - Integration tests using Stripe CLI / test webhooks for payment success, 3DS failure, partial refund, and idempotent retry handling.
  - E2E tests (Playwright) covering multi-currency storefront browsing, 3D viewer canvas mount & variant switching, checkout completion, and admin order fulfillment.
- **3D Performance Budgets**:
  - Compressed `.glb` payload `< 3 MB` (mobile LOD) / `< 8 MB` (desktop LOD), First Contentful Paint `< 1.8s`, zero WebGL context leaks across route transitions.
- **Operational Readiness**:
  - Webhook DLQ alerting, reconciliation discrepancy alerts (`0` tolerance), and automated DB backups.
