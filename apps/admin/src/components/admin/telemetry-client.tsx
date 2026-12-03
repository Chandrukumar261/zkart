"use client";

import { useMemo, useState } from "react";
import { Code2, Download, Megaphone, MousePointerClick, Search } from "lucide-react";

export interface TelemetryEventView {
  id: string;
  sessionId: string;
  customerEmail: string | null;
  eventType: string;
  path: string;
  productTitle: string | null;
  category: string | null;
  audience: string | null;
  finishName: string | null;
  scrollDepth: number;
  dwellSeconds: number;
  locale: string;
  currency: string;
  deviceType: string;
  metadataJson: string;
  createdAt: string;
}

export function TelemetryClient({
  events,
}: {
  events: TelemetryEventView[];
}) {
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("all");
  const [devMode, setDevMode] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (audienceFilter !== "all" && e.audience !== audienceFilter) {
        return false;
      }
      if (
        q &&
        !e.path.toLowerCase().includes(q) &&
        !e.eventType.toLowerCase().includes(q) &&
        !(e.productTitle ?? "").toLowerCase().includes(q) &&
        !(e.finishName ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, search, audienceFilter]);

  const avgScroll =
    filtered.length > 0
      ? Math.round(
          filtered.reduce((s, e) => s + e.scrollDepth, 0) / filtered.length,
        )
      : 0;
  const avgDwell =
    filtered.length > 0
      ? Math.round(
          filtered.reduce((s, e) => s + e.dwellSeconds, 0) / filtered.length,
        )
      : 0;

  const adPersonas = useMemo(() => {
    const map: Record<string, { label: string; count: number; avgScroll: number }> = {
      mens: { label: "Men's Atelier High-Intent", count: 0, avgScroll: 0 },
      womens: { label: "Women's Atelier Luxury Affinity", count: 0, avgScroll: 0 },
      retargeting: { label: "3D Finish Configurator Retargeting", count: 0, avgScroll: 0 },
    };

    for (const e of events) {
      if (e.audience === "mens") {
        map.mens.count += 1;
        map.mens.avgScroll += e.scrollDepth;
      }
      if (e.audience === "womens") {
        map.womens.count += 1;
        map.womens.avgScroll += e.scrollDepth;
      }
      if (e.finishName || e.eventType.includes("3d") || e.eventType === "add_to_bag") {
        map.retargeting.count += 1;
        map.retargeting.avgScroll += e.scrollDepth;
      }
    }

    return Object.values(map).map((item) => ({
      ...item,
      avgScroll: item.count > 0 ? Math.round(item.avgScroll / item.count) : 0,
    }));
  }, [events]);

  const exportAdAudienceCsv = () => {
    const rows = [
      ["Session", "Email", "Audience", "Category", "3D Finish", "Scroll %", "Dwell (s)", "Locale", "Currency", "Event"].join(","),
      ...filtered.map((e) =>
        [
          e.sessionId,
          e.customerEmail ?? "anonymous",
          e.audience ?? "unisex",
          e.category ?? "-",
          `"${e.finishName ?? "-"}"`,
          e.scrollDepth,
          e.dwellSeconds,
          e.locale,
          e.currency,
          e.eventType,
        ].join(","),
      ),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zkart-ad-audience-telemetry.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Customer Events</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {filtered.length}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Avg Scroll Depth</p>
          <p className="text-brand-gradient tabular-nums font-mono mt-1 text-2xl font-bold">
            {avgScroll}%
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Avg Time on Page</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {avgDwell}s
          </p>
        </div>
      </div>

      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Megaphone className="h-4 w-4 text-[var(--accent-violet)]" />
              Audience Segments
            </h2>
            <p className="text-xs text-[var(--ink-slate)]">
              Customer cohorts grouped by finish preferences, page depth, and collection interest.
            </p>
          </div>
          <button
            type="button"
            onClick={exportAdAudienceCsv}
            className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {adPersonas.map((p) => (
            <div
              key={p.label}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-4 text-xs"
            >
              <p className="font-semibold text-[var(--ink-carbon)]">{p.label}</p>
              <p className="tabular-nums font-mono mt-2 text-xl font-bold text-[var(--accent-cobalt)]">
                {p.count} signals
              </p>
              <p className="mt-1 text-[var(--ink-slate)]">
                Avg engagement scroll: {p.avgScroll}%
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-slate)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by route, product, 3D finish, or event type"
            className="w-full rounded-md border border-[var(--border-hairline)] py-2 pl-9 pr-3 text-xs"
          />
        </div>

        <select
          aria-label="Filter telemetry by audience"
          value={audienceFilter}
          onChange={(e) => setAudienceFilter(e.target.value)}
          className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
        >
          <option value="all">Audience: All</option>
          <option value="mens">Men&apos;s</option>
          <option value="womens">Women&apos;s</option>
          <option value="unisex">Unisex</option>
        </select>

        <button
          type="button"
          onClick={() => setDevMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
            devMode
              ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/10 text-[var(--accent-cobalt)]"
              : "border-[var(--border-hairline)]"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Developer JSON
        </button>
      </div>

      <section className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-slate)]">
              <tr>
                <th className="px-3 py-2.5 text-left">Event</th>
                <th className="px-3 py-2.5 text-left">Route & Product</th>
                <th className="px-3 py-2.5 text-left">Audience / Finish</th>
                <th className="px-3 py-2.5 text-right">Scroll %</th>
                <th className="px-3 py-2.5 text-right">Dwell</th>
                <th className="px-3 py-2.5 text-left">Region</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--accent-cobalt)]">
                    <span className="inline-flex items-center gap-1">
                      <MousePointerClick className="h-3 w-3" />
                      {ev.eventType}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-mono text-[11px]">{ev.path}</p>
                    {ev.productTitle && (
                      <p className="text-[var(--ink-slate)]">{ev.productTitle}</p>
                    )}
                    {devMode && (
                      <pre className="mt-1 rounded bg-[var(--surface-stone)] p-2 font-mono text-[10px]">
                        {ev.metadataJson}
                      </pre>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="capitalize">{ev.audience ?? "unisex"}</p>
                    {ev.finishName && (
                      <p className="text-[var(--ink-slate)]">{ev.finishName}</p>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {ev.scrollDepth}%
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {ev.dwellSeconds}s
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">
                    {ev.locale} ({ev.deviceType})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
