'use client'

import Link from 'next/link'
import { useState } from 'react'

const trivial = new Set(['a', 'an', 'can', 'do', 'for', 'i', 'in', 'my', 'need', 'on', 'the', 'to', 'with'])
function tokens(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(word => word && !trivial.has(word))
}

export default function ServiceSearch({ services }) {
  const [query, setQuery] = useState('')
  const words = tokens(query)
  const matches = words.length ? services.map(service => {
    const title = tokens(service.title)
    const aliases = tokens(service.aliases ?? '')
    const description = tokens(service.description)
    const matched = words.map(word => {
      const match = pool => pool.some(token => token === word || (word.length >= 3 && token.startsWith(word)))
      return match(title) ? 4 : match(aliases) ? 3 : match(description) ? 1 : 0
    })
    return { service, score: matched.reduce((sum, weight) => sum + weight, 0), matched: matched.every(Boolean) }
  }).filter(result => result.matched).sort((a, b) => b.score - a.score).map(result => result.service).slice(0, 6) : []

  return <div className="pes-search">
    <label htmlFor="pes-service-search">What electrical work do you need?</label>
    <div className="pes-search-field"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" id="pes-service-search" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} placeholder="Try panel upgrade, EV charger or hot tub" aria-describedby="pes-search-hint" /></div>
    <p id="pes-search-hint" className="pes-search-hint">Find a service or see what goes into an estimate.</p>
    {words.length > 0 ? <div className="pes-search-results">
      <p role="status">{matches.length ? matches.length + (matches.length === 1 ? ' service match' : ' service matches') : 'No matching services.'}</p>
      {matches.length ? <ul>{matches.map(item => <li key={item.href}><Link href={item.href}>{item.title} <span aria-hidden="true">↗</span></Link><small>{item.description}</small>{item.estimate && item.estimate !== item.href && <Link className="pes-estimate-inline" href={item.estimate}>See example estimate</Link>}</li>)}</ul> : <p>Try a shorter search or <Link href="/our-services/">browse services</Link>. For work outside the estimator, <Link href="/contact/">see contact options</Link>.</p>}
    </div> : <div className="pes-search-suggestions" aria-label="Popular topics">{['Panel upgrade', 'EV charger', 'Hot tub'].map(term => <button key={term} type="button" onClick={() => setQuery(term)}>{term}</button>)}</div>}
  </div>
}
