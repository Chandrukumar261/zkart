"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCommerce } from "@/components/providers/commerce-provider";

const SESSION_KEY = "zkart_telemetry_session_v1";

function getSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return "sess_anon";
  }
}

export function trackCustomerEvent(payload: {
  eventType: string;
  path: string;
  productSlug?: string;
  productTitle?: string;
  category?: string;
  audience?: string;
  finishName?: string;
  scrollDepth?: number;
  dwellSeconds?: number;
  locale?: string;
  currency?: string;
  metadata?: Record<string, unknown>;
}) {
  if (typeof window === "undefined") return;
  const deviceType = window.innerWidth < 768 ? "mobile" : "desktop";
  fetch("/api/telemetry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    body: JSON.stringify({
      sessionId: getSessionId(),
      deviceType,
      ...payload,
    }),
  }).catch(() => {
    // Non-blocking telemetry
  });
}

export function TelemetryTracker() {
  const pathname = usePathname();
  const { region } = useCommerce();
  const startRef = useRef<number>(0);
  const maxScrollRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = Date.now();
    maxScrollRef.current = 0;

    const audience = pathname.includes("/mens")
      ? "mens"
      : pathname.includes("/womens")
        ? "womens"
        : undefined;

    trackCustomerEvent({
      eventType: pathname.startsWith("/collections")
        ? "collection_view"
        : "page_view",
      path: pathname,
      audience,
      locale: region.locale,
      currency: region.currency,
      scrollDepth: 10,
      dwellSeconds: 0,
    });

    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(
        100,
        Math.round((window.scrollY / docHeight) * 100),
      );
      if (pct > maxScrollRef.current) {
        maxScrollRef.current = pct;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      const dwellSeconds = Math.max(
        1,
        Math.round((Date.now() - startRef.current) / 1000),
      );
      if (maxScrollRef.current >= 25 || dwellSeconds >= 4) {
        trackCustomerEvent({
          eventType: "page_scroll_depth",
          path: pathname,
          audience,
          locale: region.locale,
          currency: region.currency,
          scrollDepth: maxScrollRef.current,
          dwellSeconds,
        });
      }
    };
  }, [pathname, region.locale, region.currency]);

  return null;
}
