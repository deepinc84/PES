import "server-only";
import { cache } from "react";
import { getTrustedSitePlan, getTrustedSitemapState } from "./trusted-engine";
import { selectPublishedCards } from "./platinum-archive-policy.mjs";

export const getPublicPriceHistory = cache(async () => {
  if (process.env.PES_QUOTE_ARCHIVE_ENABLED !== "true" || process.env.PES_ENGINE_ENABLED === "false") return [];
  const origin = process.env.PES_QUOTE_ARCHIVE_URL?.trim();
  const key = process.env.PES_QUOTE_ARCHIVE_READ_KEY?.trim();
  if (!origin || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin) || !key || !key.startsWith("sb_secret_")) return [];
  try {
    const [plan, sitemap] = await Promise.all([getTrustedSitePlan(), getTrustedSitemapState()]);
    if (!plan.ok || plan.sitePlan.site.domain !== "pt-electrical.com" ||
        plan.sitePlan.site.active !== true || plan.sitePlan.features.quoteArchive !== true ||
        !sitemap.ok || !sitemap.active) return [];
    // Source must consist solely of admin-reviewed frozen cohort snapshots.
    // Read only the public projections; never access underlying observations.
    const url = new URL("/rest/v1/pes_quote_archive_snapshot", origin);
    url.searchParams.set("select","month_start,area_slug,service,rate_version,low_cad,high_cad,sample_band");
    url.searchParams.set("order","month_start.desc,service.asc,area_slug.asc");
    url.searchParams.set("limit","250");
    const response = await fetch(url, {
      headers: { apikey: key, accept: "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return [];
    const snapshots = await response.json();
    if (!Array.isArray(snapshots)) return [];
    return selectPublishedCards(snapshots.map(s => ({
      approved: true, demo: false, currency: "CAD", city: "calgary",
      area: s.area_slug === "city" ? null : s.area_slug, service: s.service,
      period: typeof s.month_start === "string" && s.month_start.endsWith("-01") ? s.month_start.slice(0,7) : null,
      rateVersion: s.rate_version, low: s.low_cad, high: s.high_cad, sampleBand: s.sample_band,
    })), { enabled: true, engineActive: true, entitled: true });
  } catch {
    return [];
  }
});

export function archiveAreaSlugs(cards) {
  const counts = new Map();
  for (const card of cards) if (card.area) counts.set(card.area, (counts.get(card.area) || 0) + 1);
  return [...counts].filter(([,count]) => count >= 2).map(([slug]) => slug).sort();
}
