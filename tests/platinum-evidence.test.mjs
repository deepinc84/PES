import assert from 'node:assert/strict'
import test from 'node:test'
import { collectAreaServiceLinks, collectPlatinumEvidence, serviceSlug } from '../lib/platinumEvidence.mjs'

const serviceRoute = '/electrician-services/electrical-inspections'
const key = 'electrical-inspections'
const publishedAt = '2026-11-01T00:00:00Z'
const location = { neighborhood: 'Ranchlands', city: 'Calgary', street: 'Private Street', lat: 51, lng: -114 }
const projectPath = '/projects/example'
const areaPath = '/service-areas/ranchlands'
const updatePath = '/updates/example'
const makeManaged = (template, items) => ({ok:true, active:true, mode:'create',page:{template,site:{domain:'pt-electrical.com'},items}})
const makeRoute = route => ({ route, indexable:true, mode:'create', canonical:'https://pt-electrical.com'+route+'/' })
const makeProject = overrides => ({href:projectPath+'/',title:'Private source name',assets:[{url:'/secret'}],serviceKey:key,serviceHref:serviceRoute+'/',publishedAt,location,...overrides})
const makeArea = overrides => ({href:areaPath+'/',scope:'neighborhood',name:'Ranchlands',city:'Calgary',...overrides})
const makeUpdate = overrides => ({route:updatePath,serviceKey:key,publishedAt,location,...overrides})
const setup = (project = makeProject(), area = makeArea(), update = makeUpdate()) => ({
  serviceRoute,
  projects:makeManaged('projectIndex',[project]),
  serviceAreas:makeManaged('serviceAreaIndex',[area]),
  geoPosts:{ok:true,active:true,items:[update]},
  sitemap:{ok:true,active:true,entries:[projectPath,areaPath,updatePath].map(makeRoute)}
})

test('uses authoritative same-tenant links for exact service, omits source copy, image and private location details', () => {
  const area = {label:'Ranchlands', href:areaPath+'/'}
  assert.deepEqual(collectPlatinumEvidence(setup()), [
    {href:projectPath+'/',kind:'project',area}, {href:updatePath+'/',kind:'geo-post',area}
  ])
})

test('does not infer aliases, broad matches, unsafe paths, or draft project evidence', () => {
  for (const invalid of [
    {serviceKey:'home-inspection'}, {serviceHref:'/our-services/'}, {serviceHref:'//evil.test/electrician-services/'+key},
    {href:'//evil.test/projects/example'}, {href:projectPath+'?next=/foo'}, {publishedAt:null}
  ]) assert.equal(collectPlatinumEvidence(setup(makeProject(invalid), undefined, {})).length, 0)
  assert.equal(serviceSlug('https://pt-electrical.com'+serviceRoute), null)
})

test('disabled or failed sources stay off; noncanonical or noindex links stay off', () => {
  const sources = setup()
  assert.deepEqual(collectPlatinumEvidence({...sources,sitemap:{ok:false,active:true,entries:sources.sitemap.entries}}),[])
  assert.deepEqual(collectPlatinumEvidence({...sources,projects:{...sources.projects,active:false},geoPosts:{...sources.geoPosts,ok:false}}),[])
  sources.sitemap.entries[0].canonical = 'https://elsewhere.example/'
  sources.sitemap.entries[2].indexable = false
  assert.deepEqual(collectPlatinumEvidence(sources),[])
})

test('a city, quadrant, wrong city or unpublished neighbourhood never gets inferred or linked', () => {
  for (const wrong of [{scope:'city'},{scope:'quadrant'},{city:'Edmonton'},{href:'/service-areas/not-canonical/'}]) {
    const rows=collectPlatinumEvidence(setup(undefined,makeArea(wrong)))
    assert.equal(rows.length,2)
    assert.ok(rows.every(row=>row.area === null))
  }
  const rows=collectPlatinumEvidence(setup(makeProject({location:{city:'Calgary',quadrant:'NW'}})))
  assert.equal(rows[0].area,null)
})

test('reciprocal links require exact evidence represented by an existing native service', () => {
  const area = {...makeArea(), slug:'ranchlands'}
  const services = { [key]:['Electrical Inspections'], 'electrical-maintenance':['Maintenance'] }
  assert.deepEqual(collectAreaServiceLinks({ area, services, sources:setup() }), [{label:'Electrical Inspections',href:serviceRoute+'/'}])
  assert.deepEqual(collectAreaServiceLinks({ area:{...area,scope:'city'}, services, sources:setup() }), [])
  assert.deepEqual(collectAreaServiceLinks({ area:{...area,slug:'different'}, services, sources:setup() }), [])
})
