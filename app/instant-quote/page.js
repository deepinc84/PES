import Link from "next/link";
import { listElectricalServices } from "../../lib/electrical-estimator/index.mjs";
import QuoteForm from "./quote-form";
import styles from "./quote.module.css";

export const metadata = {
  title: "Electrical Cost Estimator | Platinum Electrical Services",
  alternates: { canonical: "/instant-quote/" },
  description: "Explore electrical project budgets for Calgary, from receptacles and lighting to service upgrades and rewiring. Get a private planning estimate or learn what needs an assessment.",
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }) {
  const services = listElectricalServices().map(({ id, label, kind, fields }) => ({ id, label, kind, fields }));
  const params = await searchParams;
  const selected = typeof params?.service === "string" && services.some(({ id }) => id === params.service)
    ? params.service : "";
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.shell}>
          <p className={styles.kicker}>Platinum Electrical Services · Calgary</p>
          <h1>What will your electrical project cost?</h1>
          <p className={styles.intro}>
            Start with the work you want done. Get a planning range when the scope is clear,
            or see what an electrician needs to confirm before pricing it. No account, email or street address.
          </p>
        </div>
      </header>
      <div className={styles.shell}>
        <QuoteForm services={services} selected={selected} />
        <div className={styles.note}>
          <h2>What can change the price?</h2>
          <p>Access, cable distance, existing wiring, equipment, permits and utility work can change the total.
             If anything about the site is uncertain, use the assessment path rather than guessing.</p>
          <p>This resource does not accept or book work. <Link href="/electrician-services/">Explore the electrical service guides.</Link></p>
        </div>
      </div>
    </div>
  );
}
