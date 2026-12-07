import 'server-only'
import { cache } from 'react'

const SITE_PLAN_PATH = '/api/v1/site-plan'
const PAGE_OVERRIDE_PATH = '/api/v1/page-override'
const SITEMAP_PATH = '/api/v1/sites/sitemap'
const SUPPORTED_PAGE_SCHEMA_VERSION = '1.0'

const APPROVED_ORIGIN = 'https://trusted-engine.vercel.app'
const NATIVE_OVERRIDE_PATHS = new Set(['/trusted-test', '/electrician-services/electrical-inspections'])

export const trustedSitePlanRequest = Object.freeze({
  site: 'pes',
  domain: process.env.TRUSTED_ENGINE_SITE_DOMAIN?.trim() || 'pt-electrical.com',
  framework: 'nextjs',
  industry: 'electrical',
  location: Object.freeze({ city: 'Calgary', region: 'AB' }),
})

function engineConfig() {
  const baseUrl = process.env.TRUSTED_ENGINE_URL?.trim()
  const apiKey = process.env.TRUSTED_ENGINE_API_KEY?.trim()
  if (process.env.PES_ENGINE_ENABLED === 'false') return { status: 'disabled' }
  if (!baseUrl || !apiKey) return { status: 'not_configured' }
  if ((baseUrl !== APPROVED_ORIGIN && baseUrl !== `${APPROVED_ORIGIN}/`) || trustedSitePlanRequest.domain !== 'pt-electrical.com') return { status: 'invalid_configuration' }
  return { baseUrl: APPROVED_ORIGIN, apiKey }
}

function failure(code, message, httpStatus = null) {
  return { ok: false, status: code, httpStatus, sitePlan: null, error: message }
}

async function trustedFetch(path, fetchOptions = {}) {
  const config = engineConfig()
  if (config.status) {
    return { ok: false, status: config.status, httpStatus: null, data: null, error: 'Trusted Engine is not enabled or configured for PES.' }
  }
  const endpoint = new URL(path, config.baseUrl)

  try {
    const response = await fetch(endpoint, {
      ...fetchOptions,
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        'x-trusted-site-domain': trustedSitePlanRequest.domain,
        accept: 'application/json',
        ...(fetchOptions.headers ?? {}),
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })

    if (!response.ok) {
      const code = response.status === 401 || response.status === 403 ? 'unauthorized' : 'upstream_error'
      return { ok: false, status: code, httpStatus: response.status, data: null, error: `Trusted Engine returned HTTP ${response.status}.` }
    }

    return { ok: true, status: 'connected', httpStatus: response.status, data: await response.json(), error: null }
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    return { ok: false, status: timedOut ? 'timeout' : 'unavailable', httpStatus: null, data: null, error: timedOut ? 'Trusted Engine timed out.' : 'Trusted Engine is unavailable.' }
  }
}

/** Fetches the account/capability contract from Trusted Engine. */
async function fetchTrustedSitePlan() {
  const result = await trustedFetch(SITE_PLAN_PATH, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(trustedSitePlanRequest),
  })

  if (!result.ok) return failure(result.status, result.error, result.httpStatus)
  const sitePlan = result.data
  if (!sitePlan?.site?.id || typeof sitePlan.features !== 'object') {
    return failure('invalid_response', 'Trusted Engine returned an invalid site-plan response.', result.httpStatus)
  }

  return { ok: true, status: 'connected', httpStatus: result.httpStatus, sitePlan, error: null }
}

export async function getTrustedSitePlan() {
  return fetchTrustedSitePlan()
}

export function normalizeTrustedPath(path) {
  if (!path || path === '/') return '/'
  return `/${String(path).split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '')}`
}

/**
 * Gives Trusted Engine an opportunity to alter one route. Failure or inactive
 * entitlement deliberately returns no override so the local PES site remains intact.
 */
export async function getTrustedPageOverride(path, { scope = 'native' } = {}) {
  const route = normalizeTrustedPath(path)
  if (scope !== 'managed' && !NATIVE_OVERRIDE_PATHS.has(route)) {
    return { ok: true, active: false, mode: 'none', route, status: 'native' }
  }
  return readTrustedPageOverride(route)
}

// Memoize only within one React render request (page plus metadata).
const readTrustedPageOverride = cache(async (route) => {
  const result = await trustedFetch(`${PAGE_OVERRIDE_PATH}?path=${encodeURIComponent(route)}`, { method: 'GET' })

  if (result.status === 'disabled') return { ok: true, active: false, mode: 'none', route, status: 'disabled' }
  if (!result.ok) {
    return { ok: false, active: false, mode: 'none', route, status: result.status, error: result.error }
  }

  const data = result.data
  if (!data || data.schemaVersion !== SUPPORTED_PAGE_SCHEMA_VERSION) {
    return { ok: false, active: false, mode: 'none', route, status: 'unsupported_schema', error: 'Trusted Engine returned an unsupported page schema.' }
  }

  const allowedModes = new Set(['none', 'partial', 'replace', 'create', 'redirect'])
  if (typeof data.active !== 'boolean' || !allowedModes.has(data.mode)) {
    return { ok: false, active: false, mode: 'none', route, status: 'invalid_response', error: 'Trusted Engine returned an invalid page mode.' }
  }

  if (data.active !== true) return { ok: true, active: false, mode: 'none', route, status: 'disabled' }
  const pageTemplates = new Set(['project', 'projectIndex', 'serviceArea', 'serviceAreaIndex'])
  const validPage = data.page && typeof data.page === 'object' && !Array.isArray(data.page) &&
    (pageTemplates.has(data.page.template) || (Array.isArray(data.page.sections) && data.page.sections.length > 0))
  const allowedNative = route !== '/electrician-services/electrical-inspections' || data.mode === 'partial' || data.mode === 'none'
  if (!allowedNative) return { ok: true, active: false, mode: 'none', route, status: 'native' }
  if (((data.mode === 'create' || data.mode === 'replace') && !validPage) ||
      (data.mode === 'partial' && !Array.isArray(data.operations))) {
    return { ok: false, active: false, mode: 'none', route, status: 'invalid_response', error: 'Trusted Engine did not return renderable content.' }
  }


  return {
    ok: true,
    active: data.active === true,
    mode: data.active === true ? data.mode : 'none',
    route,
    operations: Array.isArray(data.operations) ? data.operations : [],
    page: data.page && typeof data.page === 'object' ? data.page : null,
    seo: data.seo && typeof data.seo === 'object' ? data.seo : null,
    destination: typeof data.destination === 'string' ? data.destination : null,
    permanent: data.permanent !== false,
    status: 'connected',
    error: null,
  }
})

/**
 * Returns authoritative Engine sitemap decisions. Any failure deliberately
 * reports inactive so PES falls back to its native sitemap unchanged.
 */
export async function getTrustedSitemapState() {
  const result = await trustedFetch(SITEMAP_PATH, { method: 'GET' })
  if (result.status === 'disabled' || (result.ok && result.data?.active === false)) {
    return { ok: true, active: false, entries: [], status: 'disabled', error: null }
  }
  if (!result.ok || result.data?.active !== true || !Array.isArray(result.data.entries)) {
    return { ok: false, active: false, entries: [], status: result.ok ? 'invalid_response' : result.status, error: result.error }
  }

  return {
    ok: true,
    active: true,
    entries: result.data.entries.filter((entry) => typeof entry?.route === 'string' && /^\/[a-z0-9_/-]*$/i.test(entry.route) && !entry.route.includes('//')).map((entry) => ({
      route: normalizeTrustedPath(entry?.route),
      mode: typeof entry?.mode === 'string' ? entry.mode : '',
      indexable: entry?.indexable === true,
      canonical: typeof entry?.canonical === 'string' ? entry.canonical : null,
      robots: entry?.robots ?? null,
      lastmod: typeof entry?.lastmod === 'string' ? entry.lastmod : null,
    })),
    status: 'connected',
    error: null,
  }
}

/** Site-scoped public geo-posts only; do not fall back to drafts or direct DB reads. */
export const getTrustedGeoPostEvidence = cache(async () => {
  const response = await trustedFetch('/api/v1/sites/geo-posts', { method: 'GET' })
  const data = response.data
  if (response.ok && data?.schemaVersion === SUPPORTED_PAGE_SCHEMA_VERSION && data.active === false) {
    return { ok: true, active: false, items: [] }
  }
  if (!response.ok || data?.schemaVersion !== SUPPORTED_PAGE_SCHEMA_VERSION ||
      data.active !== true || data.site?.domain !== trustedSitePlanRequest.domain ||
      !Array.isArray(data.items)) {
    return { ok: false, active: false, items: [] }
  }
  return { ok: true, active: true, items: data.items.map(item => ({
    route: item?.route,
    serviceKey: item?.serviceKey,
    publishedAt: item?.publishedAt,
    location: { city: item?.location?.city, neighborhood: item?.location?.neighborhood },
  })) }
})
