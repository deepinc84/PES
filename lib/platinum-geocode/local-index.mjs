import { createHmac } from "node:crypto";
import { CALGARY_AREAS } from "../platinum-archive-policy.mjs";

export function normalizeCalgaryCivicAddress(address) {
  // Require number, meaningful road text and an explicit city quadrant.
  // No fuzzy matches, units, geocoder suggestions, commercial lookups, or address logs.
  if (typeof address !== "string" || address.length > 100) return null;
  const key = address.toUpperCase().trim().replace(/[.]/g,"").replace(/ +/g," ");
  if (!/^\d{1,7}[A-Z]? [A-Z0-9]+(?:[- ][A-Z0-9]+)*(?: NW| NE| SW| SE)$/.test(key)) return null;
  return key;
}

export function normalizePropertyId(propertyId) {
  return typeof propertyId === "string" && /^[a-z0-9_-]{1,120}$/i.test(propertyId) ? propertyId : null;
}

function hmac(secret, purpose, value) {
  return createHmac("sha256",secret).update(purpose + "\0" + value).digest("hex");
}

export function indexCalgaryRows(rows, secret) {
  if (typeof secret !== "string" || secret.length < 32 || !Array.isArray(rows)) return Object.create(null);
  const out = Object.create(null);
  for (const row of rows) {
    const address = normalizeCalgaryCivicAddress(row?.address);
    const id = normalizePropertyId(row?.propertyId);
    if (!address || !id) continue;
    const addr = hmac(secret,"pes-address-v1",address);
    const area = CALGARY_AREAS.has(row.neighbourhood) ? row.neighbourhood : null;
    if (!area) { out[addr] = false; continue; }
    const propertyHash = hmac(secret,"pes-property-v1",id);
    const candidate = { area, propertyHash };
    if (Object.hasOwn(out,addr) && (out[addr]?.area !== area || out[addr]?.propertyHash !== propertyHash)) out[addr] = false;
    else out[addr] = candidate;
  }
  return out;
}

// Expose only to a consent-gated server request after an owner-approved, dated
// local index has been loaded. Never expose propertyHash directly to a user.
export function resolveCalgaryCivicAddress({ address, index, secret, explicitConsent } = {}) {
  const value = normalizeCalgaryCivicAddress(address);
  if (explicitConsent !== true || !value || typeof secret !== "string" || secret.length < 32 ||
      !index || typeof index !== "object") return null;
  const match = index[hmac(secret,"pes-address-v1",value)];
  if (!match || !CALGARY_AREAS.has(match.area) || !/^[a-f0-9]{64}$/.test(match.propertyHash)) return null;
  return { city: "calgary", area: match.area, propertyHash: match.propertyHash, precision: "civic-address" };
}
