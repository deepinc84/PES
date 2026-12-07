import Link from 'next/link'
import { cache } from 'react'
import { getTrustedGeoPostEvidence, getTrustedPageOverride, getTrustedSitemapState } from '@/lib/trusted-engine'
import { collectPlatinumEvidence } from '@/lib/platinumEvidence.mjs'

export const getPlatinumEvidenceSources = cache(async () => {
  const sitemap = await getTrustedSitemapState()
  if (!sitemap.active) return { sitemap }
  const read = path => getTrustedPageOverride(path, { scope: 'managed' })
  const [projects, serviceAreas, geoPosts] = await Promise.all([read('/projects'), read('/service-areas'), getTrustedGeoPostEvidence()])
  return { sitemap, projects, serviceAreas, geoPosts }
})

export default async function ServiceEvidence({ route }) {
  const evidence = collectPlatinumEvidence({ ...(await getPlatinumEvidenceSources()), serviceRoute: route })
  if (!evidence.length) return null
  const areas = [...new Map(evidence.filter(item => item.area).map(item => [item.area.href, item.area])).values()]
  return (
    <section className="section wrap" aria-label="Documented work">
      <h2>Documented work for this service</h2>
      <ul className="project-index-grid" style={{display:'grid', gridAutoFlow:'column', gridTemplateColumns:'none', gridAutoColumns:'minmax(min(15rem, 100%), 1fr)', overflowX:'auto', padding:'0 0 .75rem', listStyle:'none'}}>
        {evidence.map(({ href, kind, area }, index) => (
          <li className="project-index-card project-index-content" key={href}>
            <p className="eyebrow dark">{kind === 'project' ? 'Project record' : 'Project update'}</p>
            <h3><Link href={href}>{kind === 'project' ? 'View project record' : 'Read project update'} {index + 1}{area ? ` in ${area.label}` : ''}</Link></h3>
          </li>
        ))}
      </ul>
      {areas.length ? <div className="link-panel"><h3>Neighbourhoods with work in this service</h3>{areas.map(area => <Link key={area.href} href={area.href}>{area.label}<span aria-hidden="true">→</span></Link>)}</div> : null}
    </section>
  )
}
