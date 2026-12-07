import {readFileSync,appendFileSync} from 'node:fs'
const original=globalThis.fetch
const gate=process.env.PES_QA_MODE_FILE
const hits=process.env.PES_QA_HITS_FILE
const sample='PUBLIC ENGINE FIXTURE'
const requests=new URL('https://trusted-engine.vercel.app')
globalThis.fetch=async function(url,options){
 const target=new URL(typeof url==='string'||url instanceof URL?url:url.url,'http://localhost')
 if(target.origin!==requests.origin)return original.apply(this,arguments)
 if(!gate||!hits)throw new Error('Do not use fixture without scoped files')
 const scenario=readFileSync(gate,'utf8').trim()
 appendFileSync(hits,scenario+' '+target.pathname+' '+target.searchParams.get('path')+'\n')
 if(options?.redirect!=='error'||options?.cache!=='no-store')throw new Error('Managed content fetches must not follow redirects or cache')
 if(scenario==='transport')throw new Error('Mock temporary connection failure')
 if(scenario==='unauthorized')return Response.json({code:'invalid_key'},{status:401})
 if(scenario==='timeout')throw new DOMException('Simulated timeout','TimeoutError')
 if(scenario==='upstream')return Response.json({error:'unavailable'},{status:503})
 if(scenario==='malformed')return Response.json({not:'the Engine contract'})
 const off=scenario==='disabled'
 if(target.pathname==='/api/v1/site-plan')return Response.json({site:{id:'pes',active:!off,name:'Platinum Electrical Services',domain:'pt-electrical.com'},features:{projects:!off,serviceAreas:!off},navigation:{headerLinks:[],footerLinks:[]}})
 if(target.pathname==='/api/v1/sites/sitemap')return Response.json({active:!off,entries:off?[]:[{route:'/qa-engine-page',mode:'create',indexable:true},{route:'/projects',mode:'create',indexable:true},{route:'/service-areas',mode:'create',indexable:true}]})
 if(target.pathname==='/api/v1/page-override'){
   const route=target.searchParams.get('path')
   if(off)return Response.json({schemaVersion:'1.0',active:false,mode:'none',route})
   const seo={canonical:'https://pt-electrical.com'+route+'/',title:'Engine QA'}
   if (route==='/qa-engine-page'||route==='/projects'||route==='/service-areas') return Response.json({schemaVersion:'1.0',active:true,mode:'create',route,page:{seo,sections:[{type:'content',props:{heading:sample,body:'This exists only while the mock Engine is connected.'}}]}})
   if (route==='/electrician-services/electrical-inspections') return Response.json({schemaVersion:'1.0',active:true,mode:'partial',route,operations:[{action:'insertAfter',target:'hero',section:{id:'test-partial',type:'content',props:{heading:'PUBLIC ENGINE PARTIAL FIXTURE'}}}]})
   return Response.json({schemaVersion:'1.0',active:true,mode:'none',route})
 }
 throw new Error('Unexpected Engine fixture endpoint '+target.pathname)
}
