import QuoteForm from "./quote-form";
import styles from "./quote.module.css";

export const metadata = {
  title: "Instant electrical estimate",
  alternates: { canonical: "/instant-quote/" },
  description: "Try a Calgary electrical estimating demo for EV chargers, hot tubs and finished-home rewiring. See the assumptions behind the planning range.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.shell}>
          <p className={styles.kicker}>Platinum Electrical Services / Estimating demo</p>
          <h1>Budget for your next electrical project.</h1>
          <p className={styles.intro}>See an example price range for a home EV charger, hot tub hookup or finished-home rewire in Calgary. No email or street address needed.</p>
        </div>
      </header>
      <div className={styles.shell}>
        <QuoteForm />
        <div className={styles.note}>
          <h2>What makes the price change?</h2>
          <p>Distance, a difficult cable route or additional work can change the budget. A licensed electrician must confirm the scope, equipment and site conditions before providing a current quote.</p>
        </div>
      </div>
    </div>
  );
}
