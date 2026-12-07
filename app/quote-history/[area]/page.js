import { notFound } from "next/navigation";
import { archiveAreaSlugs, getPublicPriceHistory } from "@/lib/platinum-archive.server";
import { CALGARY_AREAS } from "@/lib/platinum-archive-policy.mjs";
import QuoteHistory from "../quote-history";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }) {
  const { area } = await params;
  const cards = CALGARY_AREAS.has(area) ? await getPublicPriceHistory() : [];
  return { title: "Electrical quote history" + (CALGARY_AREAS.has(area) ? " in " + CALGARY_AREAS.get(area) : ""),
    ...(archiveAreaSlugs(cards).includes(area) ? {alternates:{canonical:`/quote-history/${area}/`}} : {}),
    robots:{index:archiveAreaSlugs(cards).includes(area), follow:true},
  };
}
export default async function Page({ params }) {
  const { area } = await params;
  if (!CALGARY_AREAS.has(area)) notFound();
  const all = await getPublicPriceHistory();
  if (!archiveAreaSlugs(all).includes(area)) notFound();
  return <QuoteHistory cards={all.filter(item=>item.area===area)} areaLabel={CALGARY_AREAS.get(area)} all={all} />;
}
