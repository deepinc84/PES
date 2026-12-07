// No aliases or inferred service/geography. A mapping belongs in the reviewed Engine registry.
const servicePattern = /^\/electrician-services\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/
const productionOrigin = 'https://pt-electrical.com'

function clean(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function serviceSlug(href) {
  return clean(href).match(servicePattern)?.[1] ?? null
}

function samePlace(value, other) {
  return Boolean(clean(value)) && clean(value).toLowerCase() === clean(other).toLowerCase()
}

function trustedIndex(value, template) {
  if (value?.ok !== true || value.active !== true || !['create', 'replace'].includes(value.mode) ||
      value.page?.template !== template || value.page?.site?.domain !== 'pt-electrical.com') return []
  return Array.isArray(value.page.items) ? value.page.items : []
}

function canonicalEvidencePath(value, family) {
  const raw = clean(value)
  const pattern = family === 'area' ? /^\/service-areas\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?\/?$/ :
    family === 'project' ? /^\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/ : /^\/updates\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/
  return pattern.test(raw) ? raw.replace(/\/$/, '') : null
}

function sameCanonical(value, route) {
  return value === `${productionOrigin}${route}/` || value === `${productionOrigin}${route}`
}

function indexableRoutes(state) {
  if (state?.ok !== true || state.active !== true || !Array.isArray(state.entries)) return new Set()
  return new Set(state.entries.filter(row => row?.indexable === true && ['create','replace'].includes(row.mode) &&
    sameCanonical(row.canonical, row.route)).map(row => row.route))
}

export function collectPlatinumEvidence({ serviceRoute, projects, serviceAreas, geoPosts, sitemap }) {
  const slug = serviceSlug(serviceRoute)
  if (!slug) return []
  const eligible = indexableRoutes(sitemap)
  const areas = trustedIndex(serviceAreas, 'serviceAreaIndex')
  const projectList = trustedIndex(projects, 'projectIndex')
  const postList = geoPosts?.ok === true && geoPosts.active === true && Array.isArray(geoPosts.items) ? geoPosts.items : []

  function areaFor(location) {
    const rawNeighborhood = clean(location?.neighborhood)
    // Match the Engine service-area resolver's explicit Downtown Calgary alias.
    const neighborhood = samePlace(location?.city, 'Calgary') && samePlace(rawNeighborhood, 'Downtown Calgary')
      ? 'Downtown' : rawNeighborhood
    if (!neighborhood) return null
    const matches = areas.filter(area => area?.scope === 'neighborhood' &&
      samePlace(area.city, location?.city) && samePlace(area.name, neighborhood) &&
      eligible.has(canonicalEvidencePath(area.href, 'area')))
    if (matches.length !== 1) return null
    const { name, href } = matches[0]
    return { label: name.trim(), href: `${canonicalEvidencePath(href, 'area')}/` }
  }

  const results = new Map()
  function add(item, path, kind) {
    if (!path || !eligible.has(path) || item?.serviceKey !== slug || !clean(item?.publishedAt) ||
      Number.isNaN(Date.parse(item.publishedAt)) || results.has(path)) return
    // Only expose the canonical link and an approved area name; titles, street data,
    // raw prose and image URLs are not approved for reuse by these source contracts.
    results.set(path, { href: `${path}/`, kind, area: areaFor(item.location) })
  }

  for (const item of projectList) {
    if (serviceSlug(item?.serviceHref) !== slug) continue
    add(item, canonicalEvidencePath(item.href, 'project'), 'project')
  }
  for (const item of postList) add(item, canonicalEvidencePath(item?.route, 'post'), 'geo-post')
  return [...results.values()].slice(0, 8)
}

export function collectAreaServiceLinks({ area, services, sources }) {
  if (area?.scope !== 'neighborhood' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean(area.slug))) return []
  const areaRoute = `/service-areas/${area.slug}/`
  return Object.entries(services).flatMap(([slug, [label]]) => {
    const serviceRoute = `/electrician-services/${slug}/`
    const evidence = collectPlatinumEvidence({ ...sources, serviceRoute })
    return evidence.some(item => item.area?.href === areaRoute && samePlace(item.area.label, area.name))
      ? [{ label, href: serviceRoute }] : []
  })
}
