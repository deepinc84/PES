import Link from "next/link";
import { archiveAreaSlugs } from "@/lib/platinum-archive.server";
import styles from "../instant-quote/quote.module.css";

const money = new Intl.NumberFormat("en-CA", {maximumFractionDigits: 0});
export default function QuoteHistory({ cards, areaLabel, all }) {
  return (
    <div className={styles.page}>
      <header className={styles.hero}><div className={styles.shell}>
        <p className={styles.kicker}>Platinum Electrical Services · Public price history</p>
        <h1>Electrical planning estimates in {areaLabel || "Calgary"}</h1>
        <p className={styles.intro}>Compare historical planning ranges by service and area.
        They’re grouped across separate properties without identifying the locations or customers.
        These aren’t booked jobs, invoiced totals or current quotes.</p>
      </div></header>
      <div className={styles.shell}>
        <section className={styles.note} aria-label="Planning estimate history">
          {areaLabel && <p><Link href="/quote-history/">See all Calgary estimate history</Link></p>}
          {!areaLabel && archiveAreaSlugs(all).map(slug =>
            <p key={slug}><Link href={`/quote-history/${slug}/`}>{all.find(card=>card.area===slug).areaLabel} planning ranges</Link></p>
          )}
          <div className={styles.cards}>{cards.map(card =>
            <article className={styles.form} key={JSON.stringify([card.area,card.service,card.period])}>
              <p className={styles.sectionMarker}>{card.areaLabel} · {card.period}</p>
              <h2>{card.serviceLabel}</h2>
              <p>CAD ${money.format(card.low)} to ${money.format(card.high)} before GST.</p>
              <p>{card.sampleBand} contributing properties. A range for this reporting period only.</p>
              <Link href={`/instant-quote/?service=${card.service}`}>Explore this service’s planning estimate</Link>
            </article>)}</div>
        </section>
      </div>
    </div>
  );
}
