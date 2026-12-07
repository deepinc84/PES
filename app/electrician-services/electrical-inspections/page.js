import Service, { generateMetadata as serviceMetadata } from '../[[...slug]]/page'

// Only this approved partial can use Engine content. Runtime rendering
// ensures cached build output cannot survive a later Engine failure or stop.
export const dynamic = 'force-dynamic'

const nativeService = { params: Promise.resolve({ slug: ['electrical-inspections'] }) }

export async function generateMetadata() {
  return serviceMetadata(nativeService)
}

export default function ElectricalInspections() {
  return <Service {...nativeService} />
}
