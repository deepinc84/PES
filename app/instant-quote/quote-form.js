"use client";

import { useEffect, useState } from "react";
import { areas, estimateProject, projectTypes } from "../../lib/pes-instant-quote.mjs";
import styles from "./quote.module.css";

const routeOptions = [
  { value: "short", label: "15 m or less (about 50 ft)" },
  { value: "long", label: "More than 15 m" },
  { value: "unsure", label: "Not sure" },
];
const scopeOptions = [
  { value: "standard", label: "An electrician confirmed standard scope" },
  { value: "complex", label: "Extra work is known" },
  { value: "unsure", label: "Not yet confirmed" },
];
const dollars = new Intl.NumberFormat("en-CA", {
  style: "currency", currency: "CAD", maximumFractionDigits: 0,
});

function Question({ title, name, options, hint, onChange }) {
  const hintId = hint ? `pes-${name}-hint` : undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={`pes-${name}`}>{title}</label>
      {hint && <p id={hintId}>{hint}</p>}
      <select id={`pes-${name}`} name={name} defaultValue="" required aria-describedby={hintId} onChange={onChange}>
        <option value="" disabled>Choose one</option>
        {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}

export default function QuoteForm() {
  const [result, setResult] = useState(null);
  const [project, setProject] = useState("");
  const rewire = project === "finished-rewire";
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const resetResult = () => setResult(null);

  function submit(event) {
    event.preventDefault();
    setResult(estimateProject(Object.fromEntries(new FormData(event.currentTarget))));
  }

  return (
    <div className={styles.grid}>
      <form aria-labelledby="pes-project-title" className={styles.form} onSubmit={submit} method="post">
        <noscript><p>This calculator needs JavaScript. The pricing examples do not collect contact details.</p></noscript>
        <p className={styles.sectionMarker}>01 / Project details</p>
        <h2 id="pes-project-title">Describe the job</h2>
        <Question title="Project" name="project" options={projectTypes} onChange={(event) => { setProject(event.target.value); resetResult(); }} />
        <Question title="City" name="area" options={areas} onChange={resetResult} />
        {rewire ? (
          <>
            <Question title="Floors affected" name="floors" options={[
              ...["1", "2", "3", "4"].map(value => ({ value, label: value })),
              { value: "unsure", label: "Not sure or more than four" },
            ]} hint="Only count floors being rewired, including the basement if applicable." onChange={resetResult} />
            <Question title="Approximate size of each affected floor" name="floorSize" options={[
              { value: "standard", label: "250 to 1,250 sq ft each" },
              { value: "large", label: "Outside that range or mixed scope" },
              { value: "unsure", label: "Not sure" },
            ]} onChange={resetResult} />
          </>
        ) : (
          <Question title="Approximate cable route" name="route" options={routeOptions} hint="If you don’t know the length, choose Not sure." onChange={resetResult} />
        )}
        <Question key={rewire ? "rewire-scope" : "cable-scope"} title="Has an electrician confirmed the scope?" name="scope" options={scopeOptions}
          hint={rewire ? "Standard covers branch wiring in finished walls, not a panel or service upgrade." : "Standard means compatible customer-supplied equipment and an accessible route with no extra work such as a panel upgrade, load management or trenching."} onChange={resetResult} />
        <button className={styles.button} type="submit" disabled={!ready}>Show my planning estimate<span aria-hidden="true"> →</span></button>
      </form>
      <section aria-labelledby="pes-result-title" className={styles.result}>
        <p className={styles.sectionMarker}>02 / Price guide</p>
        <h2 id="pes-result-title">Your estimate</h2>
        <div aria-live="polite" aria-atomic="true">
          {!result && <p>Choose your project details to see whether it fits a standard Calgary example.</p>}
          {result?.status === "incomplete" && <p>Choose an answer for each question.</p>}
          {result?.status === "range" && (
            <>
              <p>{result.project}</p>
              <p className={styles.amount}>{dollars.format(result.low)} to {dollars.format(result.high)}</p>
              {result.kind === "rewire" ? (
                <p>CAD before GST. Includes standard branch wiring and a one-time $150 permit administration fee. Municipal permit fees, panel or service upgrades, specialty systems and drywall or paint repairs are extra.</p>
              ) : (
                <p>CAD before GST. Example includes standard installation labour and materials for an accessible route of up to 15 m, plus a draft permit allowance and administration. Actual permit fees may vary. Charger or hot tub, upgrades, trenching and repairs to finishes are not included.</p>
              )}
            </>
          )}
          {result?.status === "review" && (
            <>
              <p className={styles.reviewTitle}>Get the scope confirmed first</p>
              <ul>{result.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
              <p>Share these details with your electrician to get a current quote. This tool does not submit a request.</p>
            </>
          )}
        </div>
        <p className={styles.disclaimer}>Example budgets only. This demo does not issue quotes, book work or send your answers anywhere.</p>
      </section>
    </div>
  );
}
