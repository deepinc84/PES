import { listElectricalServices } from "./electrical-estimator/index.mjs";

export const CALGARY_AREAS = new Map([
  ["ranchlands", "Ranchlands"], ["hidden-valley", "Hidden Valley"], ["varsity", "Varsity"],
  ["downtown-calgary", "Downtown Calgary"], ["dover", "Dover"], ["bridlewood", "Bridlewood"],
  ["coral-springs", "Coral Springs"], ["cougar-ridge", "Cougar Ridge"], ["evergreen", "Evergreen"],
  ["signal-hill", "Signal Hill"],
]);
const services = new Map(listElectricalServices().map(({ id, label }) => [id, label]));
const monthFormat = /^\d{4}-(?:0[1-9]|1[0-2])$/;
const rateFormat = /^[A-Za-z0-9._-]{1,70}$/;
const bands = new Set(["5–9", "10–19", "20+"]);
const validateAmount = n => Number.isInteger(n) && n >= 100 && n <= 100000 && n % 100 === 0;

// Snapshot input is server-only and already owner approved. Whitelist output,
// don't spread DB objects or emit an amount, locality or rate from browser input.
export function selectPublishedCards(rows, { enabled, engineActive, entitled, now = new Date() } = {}) {
  if (!enabled || !engineActive || !entitled || !Array.isArray(rows)) return [];
  const currentMonth = now.toISOString().slice(0, 7);
  const candidates = rows.filter(row => row?.approved === true &&
    row.city === "calgary" && services.has(row.service) && row.currency === "CAD" &&
    row.demo === false && bands.has(row.sampleBand) &&
    (row.area === null || CALGARY_AREAS.has(row.area)) &&
    monthFormat.test(typeof row.period === "string" ? row.period : "") && row.period > "2020-01" && row.period < currentMonth &&
    rateFormat.test(typeof row.rateVersion === "string" ? row.rateVersion : "") &&
    validateAmount(row.low) && validateAmount(row.high) && row.low <= row.high
  );

  // Don't publish a neighbourhood and a city aggregate of the same data.
  // A conflicting or repeated snapshot is suppressed, not resolved by date.
  const groups = new Map();
  for (const row of candidates) {
    const key = JSON.stringify([row.service, row.period]);
    groups.set(key, [...(groups.get(key) || []), row]);
  }
  const safe = [];
  for (const group of groups.values()) {
    if (group.some(row => row.area === null) && group.length !== 1) continue;
    if (new Set(group.map(row=>row.rateVersion)).size !== 1 ||
        new Set(group.map(row=>row.area)).size !== group.length) continue;
    safe.push(...group.map(row => ({
      city: "Calgary",
      area: row.area,
      areaLabel: row.area === null ? "Calgary" : CALGARY_AREAS.get(row.area),
      service: row.service,
      serviceLabel: services.get(row.service),
      period: row.period,
      rateVersion: row.rateVersion,
      sampleBand: row.sampleBand,
      low: row.low,
      high: row.high,
      currency: "CAD",
    })));
  }
  return safe.sort((a,b) => b.period.localeCompare(a.period) || a.serviceLabel.localeCompare(b.serviceLabel) || a.areaLabel.localeCompare(b.areaLabel));
}
