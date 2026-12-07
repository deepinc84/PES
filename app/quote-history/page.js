import { notFound } from "next/navigation";
import { getPublicPriceHistory } from "@/lib/platinum-archive.server";
import QuoteHistory from "./quote-history";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const cards = await getPublicPriceHistory();
  return { title: "Calgary electrical quote history",
    alternates:{canonical:"/quote-history/"},
    robots:{index:cards.length > 0, follow:true},
  };
}
export default async function Page() {
  const cards = await getPublicPriceHistory();
  if (!cards.length) notFound();
  return <QuoteHistory cards={cards} all={cards} />;
}
