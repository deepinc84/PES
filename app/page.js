import Link from 'next/link'
import { permanentRedirect, redirect } from 'next/navigation'
import ServiceSearch from '@/components/platinum/service-search'
import { TrustedManagedPage, trustedMetadata } from '@/components/trusted/managed-page'
import { coreServices, servicePages } from '@/data/site-content'
import { getTrustedPageOverride } from '@/lib/trusted-engine'

const localMetadata = {
  title: 'Calgary Electrician & Electrical Contractor',
  description: 'Explore residential, commercial and industrial electrical services in Calgary and plan your project with Platinum Electrical Services’ online electrical estimator.',
  alternates: { canonical: '/' },
}

export async function generateMetadata() {
  const override = await getTrustedPageOverride('/')
  return trustedMetadata(localMetadata, override)
}

const searchDetails = {
  'electrical-panels-subpanels': ['panel upgrade replacement breaker box garage subpanel fuse electrical capacity', 'panel'],
  'main-electrical-service-upgrade': ['panel upgrade main service amperage 100a 200a utility', 'service'],
  'hot-tub-installations': ['hot tub hookup spa jacuzzi outdoor circuit sauna', 'hottub'],
  'plugs-switches-wiring': ['outlet receptacle plug switch repair breaker tripping rewiring aluminum trouble electric dead', 'repair'],
  'lighting': ['light fixture dimmer switches potlights pot light bulbs retrofit led', 'fixture'],
  'electrical-inspections': ['inspection safety insurance electrician report purchase house', 'inspection'],
  'electrical-maintenance': ['commercial preventive maintenance troubleshooting industrial', 'industrial'],
  'ir-thermography-inspections': ['thermal imaging infrared scan heat hotspots', 'thermal'],
  'surge-protection': ['surge power spike lightning whole home', 'surge'],
}
const searchServices = [
  ...Object.entries(servicePages).map(([slug, [title, description]]) => ({
    title, description, href: '/electrician-services/' + slug + '/',
    aliases: searchDetails[slug]?.[0], estimate: searchDetails[slug]?.[1] ? '/instant-quote/?service=' + searchDetails[slug][1] : null,
  })),
  {
    title: 'Home EV charger installation', description: 'Explore the cost factors for adding a home charging circuit.',
    aliases: 'ev charger electric vehicle level 2 car charging station garage load management tesla', href: '/instant-quote/?service=ev',
  },
  {
    title: 'Electrical safety and urgent issues', description: 'Where to turn when you suspect a serious electrical problem.',
    aliases: 'emergency sparking smoke burning urgent outage', href: '/electrician-services/24h-emergency-electrical-services/',
  },
]

const sectors = [
  {name:'Residential', focus:'At home', href:'/residential/', description:'A tripping breaker, new EV, backyard hot tub or basement renovation can all raise the same question: will the existing system support it? Start with the work you want done, the electrical equipment you already have and the changes you expect to make later.', next:'For small repairs, note which rooms or devices are affected and when the issue started. For additions, gather the appliance or charger model, a rough idea of the route and any changes already planned. You do not need to open an electrical panel to prepare.', type:'home'},
  {name:'Commercial', focus:'At work', href:'/our-services/#commercial', description:'Commercial electrical decisions affect the people who work in or visit a building. A change to lighting, a new tenant layout or replacement equipment needs to fit business hours, site access and other trades. Agree on which areas can be shut down and when before work starts.', next:'Make a list of equipment that cannot go offline without notice and flag any spaces where access is difficult. If the reason for a fault or equipment failure is unknown, begin with an assessment rather than pricing a replacement on assumptions.', type:'commercial'},
  {name:'Industrial', focus:'On the floor', href:'/our-services/#industrial', description:'Industrial electrical work starts with how the equipment fits into the operation. An intermittent machine fault can be hard to reproduce during a short visit. Notes about the process, operating conditions and recent system changes can help separate an equipment concern from a supply or controls problem.', next:'Gather equipment model information, relevant records and the outage window available. For CNC, automation and specialty systems, share the service requirements and who is responsible for commissioning before finalizing the scope.', type:'industrial'},
]

function Illustration({ type }) {
  return <div className={'pes-illustration pes-illustration--' + type} aria-hidden="true">
    <svg width="450" height="290" viewBox="0 0 450 290" fill="none">
      <path d="M12 248h426M64 275V38m54 237V38m54 237V38m54 237V38m54 237V38m54 237V38m54 237V38M31 76h388M31 123h388M31 170h388M31 217h388" stroke="#a6a7ad" strokeOpacity=".2"/>
      {type === 'home' ? <path d="m72 133 151-88 151 88M109 114v105h228V114M181 219v-66h86v66M126 145h32m134 0h29" stroke="#e3e3e8" strokeWidth="3" /> : type === 'commercial' ? <path d="M89 220V82h272v138M72 220h307M101 104h248M101 132h248M101 161h248M101 190h248M151 82v138m73-138v138m73-138v138" stroke="#e3e3e8" strokeWidth="3" /> : <path d="M74 220V118l92 38v-55l94 48V86l110 64v70ZM122 184h26m31 0h26m31 0h26m31 0h26M278 95V54h32v62" stroke="#e3e3e8" strokeWidth="3" />}
      <path d="M24 248h124l20-19h114l20 19h124" stroke="#f54045" strokeWidth="2"/>
      <circle cx="24" cy="248" r="4" fill="#f54045"/><circle cx="426" cy="248" r="4" fill="#f54045"/>
    </svg>
  </div>
}

function localSections() {
  return [
    { id: 'hero', node: <section className="pes-home-hero wrap">
      <div className="pes-orbit" aria-hidden="true"><i/><i/><i/></div>
      <div className="pes-hero-copy">
        <p className="pes-kicker">Platinum Electrical Services · Calgary</p>
        <h1>Power.<span>Precisely.</span></h1>
        <p>Find an electrical service or estimate what the work could cost. Start with a project, an electrical problem or a question about your property.</p>
        <div className="pes-hero-links"><Link className="pes-pill" href="/instant-quote/">Start an estimate <span aria-hidden="true">↗</span></Link><Link className="pes-quiet-link" href="/our-services/">Browse services</Link></div>
      </div>
      <ServiceSearch services={searchServices}/>
    </section> },
    { id: 'core-services', node: <section className="pes-home-section wrap" aria-labelledby="pes-services-heading">
      <p className="pes-kicker">Explore the work</p><h2 id="pes-services-heading">Electrical services in Calgary.</h2>
      <p className="pes-intro">If an outlet suddenly fails, you’ll want to understand the fault before replacing anything. If you’re adding a charger, hot tub or other new equipment, start with the load it will put on the existing system. Use the service list to find the best starting point.</p>
      <ul className="pes-service-rows">{coreServices.map((service, index) => <li key={service.href}><Link href={service.href}><span className="pes-row-index" aria-hidden="true">0{index + 1}</span><strong>{service.title}</strong><span>{service.description}</span><b aria-hidden="true">↗</b></Link></li>)}</ul>
      <p className="pes-estimate-inline"><Link href="/our-services/">See the full electrical service directory ↗</Link></p>
    </section> },
    { id: 'market-capabilities', node: <section className="pes-home-section wrap">
      <p className="pes-kicker">Homes · Businesses · Facilities</p><h2>Three worlds. One standard.</h2>
      {sectors.map((sector, index) => <article className="pes-story" key={sector.type}><Illustration type={sector.type}/><div><p className="pes-kicker">0{index + 1} / {sector.focus}</p><h3>{sector.name}</h3><p>{sector.description}</p><p>{sector.next}</p><Link className="pes-detail-link" href={sector.href}>Explore {sector.name.toLowerCase()} electrical work ↗</Link></div></article>)}
    </section> },
    { id: 'emergency-service', node: <section className="pes-home-section wrap pes-safety">
      <div><p className="pes-kicker">Urgent electrical concerns</p><h2>Check safety first.</h2></div>
      <div><p>If there is fire, smoke or an immediate danger, move to safety and call 911. Do not touch damaged or exposed wiring. For a wider outage or a problem with power lines, use your utility’s outage or emergency channels.</p><p>An online estimate isn’t an emergency service. For urgent concerns that aren’t an immediate threat, seek a qualified electrician who can confirm availability.</p><Link className="pes-detail-link" href="/electrician-services/24h-emergency-electrical-services/">Electrical safety and urgent help ↗</Link></div>
    </section> },
    { id: 'why-platinum', node: <section className="pes-home-section wrap">
      <p className="pes-kicker">Practical questions</p><h2>Before you price the work.</h2>
      <p className="pes-intro">When comparing two estimates, check what each one includes. Equipment, wiring, permit and inspection arrangements, patching and disposal can all change the total. Request any exclusions in writing so you can compare the same scope rather than the numbers alone.</p>
      <div className="pes-questions">
        <details><summary>Do I need to replace my panel to install an EV charger?</summary><p>Not necessarily. The answer depends on available capacity, the charger’s requirements and what else the electrical service supplies. A qualified electrician can assess the existing service and explain whether a different charging setup or load management is an option. The estimator can help you see which details matter, but it cannot confirm the system’s capacity from a description.</p><Link href="/instant-quote/?service=ev">Explore a home EV charger estimate ↗</Link></details>
        <details><summary>Why does the same project vary in price between houses?</summary><p>A short route through an unfinished space may be straightforward. A route through a finished ceiling, across a detached garage or into an older panel can involve more work and coordination. The type of equipment, access, inspection, utility requirements and repairs to finishes may affect the final price too.</p><Link href="/electrician-services/electrical-panels-subpanels/">Learn about panels and subpanels ↗</Link></details>
        <details><summary>Can a recurring electrical fault be priced online?</summary><p>Some jobs, such as replacing an existing fixture on a working circuit, are easier to describe. A breaker that keeps tripping or multiple outlets that stop working may need testing before a repair can be identified. Write down when the issue happens and what was in use, rather than repeatedly resetting a breaker or trying to diagnose live wiring yourself.</p><Link href="/electrician-services/plugs-switches-wiring/">Outlets, switches and wiring ↗</Link></details>
        <details><summary>What information should I have ready?</summary><p>Start with the job type, the building type, the results you want and any equipment you have already selected. For a planned installation, estimate the cable route only if it is visible from a safe area. For an existing fault, describe the affected equipment or rooms and when it began. If you do not know a detail, leave it for the site assessment.</p></details>
      </div>
    </section> },
    { id: 'calgary-local', node: <section className="pes-home-section wrap pes-safety">
      <div><p className="pes-kicker">Calgary, Alberta</p><h2>Plan around the property.</h2></div><div><p>Electrical scope changes with the building. A detached garage, older wiring, a new piece of shop equipment and a recently finished basement create different access and capacity questions. A measured site visit can uncover why a seemingly identical job has a different price. For work that may involve the main service or other major changes, agree on who will handle any utility or permit coordination before scheduling.</p><p>Ask about mounting location and indoor or outdoor use early. An inspector, electrician or utility may need information about the selected equipment or layout before the scope is settled.</p><Link className="pes-detail-link" href="/calgary-electrician/electrician-in-calgary/">Calgary electrical service guide ↗</Link></div>
    </section> },
    { id: 'cta', node: <section className="pes-home-section wrap pes-metalband">
      <p className="pes-kicker">Electrical cost estimator</p><h2>Know the cost.<br/>Know the variables.</h2>
      <p>Choose the work first. Get a planning range when there is enough information, or learn what needs an in-person assessment. No account, email or street address required. An online estimate does not book work or replace a site-confirmed quote.</p>
      <Link className="pes-pill" href="/instant-quote/">Start an estimate <span aria-hidden="true">↗</span></Link>
    </section> },
  ]
}

export default async function Home() {
  const override = await getTrustedPageOverride('/')
  if (override.active && override.mode === 'redirect' && override.destination) {
    if (override.permanent) permanentRedirect(override.destination)
    redirect(override.destination)
  }
  return <TrustedManagedPage localSections={localSections()} override={override} />
}
