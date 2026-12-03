# Zkart — 3D Storefront & CRM Operations Platform

Two isolated Next.js 16 applications sharing `@zkart/core` and Prisma:

- **Customer Storefront & Portal** (`apps/customer`, port `3000`): Interactive 3D product configurator, collections (`New Arrivals`, `Men's`, `Women's`, `Collections`), multi-currency checkout, and customer account settings.
- **Zkart CRM / Admin Portal** (`apps/admin`, port `3001`): Isolated staff CRM, Customer 360° management, catalog CRUD & bulk import, orders/returns ledger, multi-warehouse inventory, activity telemetry, and AI Copilot.

## Local Development

```bash
cp .env.example .env
npm install
npx prisma db push
npm run dev:customer   # http://localhost:3000
npm run dev:admin      # http://localhost:3001
```

## Importing from GitHub for Hosting

This repository is structured for importing two separate Next.js sites from a single GitHub repository (for example, on Vercel, Railway, or Render):

1. **Customer Storefront Project**:
   - **Root Directory**: `apps/customer`
   - Includes `apps/customer/vercel.json` (runs root install, `prisma generate`, and `build:customer`).
2. **Admin CRM Project**:
   - **Root Directory**: `apps/admin`
   - Includes `apps/admin/vercel.json` (runs root install, `prisma generate`, and `build:admin`).

### Environment Variables

Set the variables from `.env.example` in your hosting dashboard (`DATABASE_URL`, `ADMIN_SESSION_SECRET`, `ADMIN_STAFF_PASSCODE`, plus optional Stripe/Clerk/PayPal/Razorpay keys).
> Note: Local development defaults to file-backed SQLite (`file:./dev.db`). For multi-instance serverless hosting (like Vercel), point Prisma to a persistent hosted database (`Turso`/`libSQL` or `PostgreSQL`).
