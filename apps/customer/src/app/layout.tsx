import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { AuthWrapper } from "@/components/providers/auth-wrapper";
import { CommerceProvider } from "@/components/providers/commerce-provider";
import { TelemetryTracker } from "@/components/providers/telemetry-tracker";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  DEFAULT_STORE_MENU_ITEMS,
  listStoreMenuItems,
} from "@zkart/core/catalog-repo";
import type { StoreMenuItemDTO } from "@zkart/core/catalog-types";

export const dynamic = "force-dynamic";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const uiFont = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-ui",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Zkart — Global 3D E-Commerce Platform",
  description:
    "Worldwide 3D product commerce with interactive PBR configurators, Customer Portal, Admin OMS, and multi-gateway checkout.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#090b12" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  let initialMenuItems: StoreMenuItemDTO[];
  try {
    initialMenuItems = await listStoreMenuItems();
  } catch {
    initialMenuItems = DEFAULT_STORE_MENU_ITEMS.map((item) => ({ ...item }));
  }

  return (
    <html
      lang="en-US"
      className={`${displayFont.variable} ${uiFont.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--canvas-porcelain)] text-[var(--ink-carbon)] antialiased">
        <AuthWrapper publishableKey={publishableKey}>
          <CommerceProvider>
            <TelemetryTracker />
            <div className="flex min-h-screen flex-col">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--accent-cobalt)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
              >
                Skip to main content
              </a>
              <SiteHeader initialMenuItems={initialMenuItems} />
              <main id="main-content" className="flex-1">{children}</main>
              <SiteFooter />
            </div>
          </CommerceProvider>
        </AuthWrapper>
      </body>
    </html>
  );
}
