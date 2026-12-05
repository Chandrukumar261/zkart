import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { AuthWrapper } from "@/components/providers/auth-wrapper";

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
  title: "Zkart Admin Portal — Operations & 3D Studio",
  description:
    "Isolated Zkart staff back-office for PIM, 3D asset studio, multi-warehouse OMS, double-entry ledger, and RBAC.",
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

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  return (
    <html
      lang="en-US"
      className={`${displayFont.variable} ${uiFont.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--canvas-porcelain)] text-[var(--ink-carbon)] antialiased">
        <AuthWrapper publishableKey={publishableKey}>{children}</AuthWrapper>
      </body>
    </html>
  );
}
