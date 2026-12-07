"use client";

import { useRef, useState } from "react";
import { buildEstimatePdf } from "./estimate-pdf.mjs";
import styles from "./quote.module.css";

const dollars = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const choice = (value, label) => ({ value, label });
const yesNo = [choice("yes", "Yes"), choice("no", "No"), choice("unsure", "Not sure")];
const schema = {
  area: {label: "City or town", options: [choice("calgary", "Calgary"), choice("airdrie", "Airdrie"), choice("chestermere", "Chestermere"), choice("okotoks", "Okotoks"), choice("other", "Somewhere else")]},
  hazard: {label: "Is there smoke, sparking, a burning smell or an immediate electrical hazard?", options: yesNo},
  scope: {label: "Has an electrician confirmed that this is standard work?", options: [choice("standard", "Yes, the standard scope is confirmed"), choice("complex", "Extra or unusual work is needed"), choice("unsure", "The scope has not been confirmed")]},
  capacity: {label: "Has a qualified electrician confirmed capacity?", hint: "Don’t remove any panel covers or test the equipment to answer.", options: yesNo},
  route: {label: "What type of cable route was confirmed?", options: [choice("open", "Open and accessible"), choice("finished", "Through finished spaces"), choice("conduit", "Conduit or specialty route"), choice("unsure", "Not sure")]},
  distance: {label: "Approximate cable length (metres)", type: "number", min: 1, max: 999},
  quantity: {label: "Number of items", type: "number", min: 1, max: 500},
  floors: {label: "Number of affected floors", type: "number", min: 1, max: 25},
  floorArea: {label: "Approximate square feet per affected floor", type: "number", min: 1, max: 50000},
  sizeConfirmed: {label: "Are the affected floors roughly the same size?", options: yesNo},
  circuits: {label: "Approximate number of circuits involved", type: "number", min: 1, max: 500},
  areaSqft: {label: "Approximate area (square feet)", type: "number", min: 1, max: 100000},
  callHours: {label: "How many labour hours did the electrician estimate?", type: "number", min: 0.5, max: 100, step: 0.5},
  supply: {label: "Who supplies the equipment?", options: [choice("equipment", "I supply the main equipment"), choice("contractor", "The electrician supplies the main equipment"), choice("all", "I supply all materials"), choice("unsure", "Not sure")]},
  load: {label: "Does the job need load management to be assessed?", options: yesNo},
  feed: {label: "What type of service did the electrician identify?", options: [choice("overhead", "Overhead"), choice("underground", "Underground"), choice("unsure", "Not sure")]},
  serviceLength: {label: "Approximate service distance (metres)", type: "number", min: 1, max: 999},
};

function Field({ name, config, onChange, value }) {
  const { label, options, hint, min, max, step } = config;
  const id = `pes-${name}`;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {hint && <p id={id + "-hint"}>{hint}</p>}
      {options ? (
        <select name={name} id={id} {...(value === undefined ? { defaultValue: "" } : { value })} onChange={onChange} required aria-describedby={hint ? id + "-hint" : undefined}>
          <option value="" disabled>Choose one</option>
          {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      ) : (
        <input name={name} id={id} type="number" min={min} max={max} step={step || 1}
          placeholder="Leave blank if not known" />
      )}
    </div>
  );
}

export default function QuoteForm({ services, selected }) {
  const [project, setProject] = useState(selected);
  const [hazard, setHazard] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const service = services.find(({ id }) => id === project);
  const fields = [...new Set(service?.fields || [])].filter(key => key in schema && !["area", "scope", "hazard"].includes(key));
  const danger = hazard === "yes" || hazard === "unsure";
  const notes = result && [
    ...(Array.isArray(result.notes) ? result.notes : result.notes ? [result.notes] : []),
    ...(Array.isArray(result.reasons) ? result.reasons : []),
    ...(typeof result.reason === "string" ? [result.reason] : []),
  ];
  const amount = result?.status === "range" ? `$${dollars.format(result.low)} to $${dollars.format(result.high)}` : null;

  function reset() {
    request.current++;
    setBusy(false);
    setResult(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (!service || danger) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    for (const key of Object.keys(input)) if (input[key] === "") delete input[key];
    const token = ++request.current;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/electrical-estimate/", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        cache: "no-store",
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Unavailable");
      const data = await response.json();
      if (request.current === token) setResult(data);
    } catch {
      if (request.current === token) setResult({ status: "offline" });
    } finally {
      if (request.current === token) setBusy(false);
    }
  }

  function downloadPdf() {
    if (!amount) return;
    const data = buildEstimatePdf({
      label: result.label || service.label,
      amount,
      notes: [
        ...(["prototype", "modeled"].includes(result.evidence) ? ["Modeled planning estimate, not verified invoice pricing."] : []),
        ...(result.scope ? [result.scope] : []),
        ...notes.filter(x => typeof x === "string"),
      ],
      version: result.version || "planning reference",
    });
    const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "platinum-electrical-planning-estimate.pdf";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className={styles.grid}>
      <form aria-labelledby="pes-project-title" className={styles.form} onSubmit={submit} onChange={reset} method="post">
        <noscript><p>Enable JavaScript to calculate and download a private planning estimate.</p></noscript>
        <p className={styles.sectionMarker}>01 / Project details</p>
        <h2 id="pes-project-title">Tell us about the work</h2>
        <div className={styles.field}>
          <label htmlFor="pes-service">What are you working on?</label>
          <select required id="pes-service" name="service" value={project} onChange={event => { setProject(event.target.value); setConfirmed(""); }}>
            <option disabled value="">Choose a service</option>
            {services.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        {service && (
          <div className={styles.field}>
            <label htmlFor="pes-hazard">{schema.hazard.label}</label>
            <select required id="pes-hazard" name="hazard" value={hazard} onChange={event => setHazard(event.target.value)}>
              <option disabled value="">Choose one</option>
              {yesNo.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        )}
        {danger && (
          <div className={styles.warning} role="status"><strong>Safety comes first.</strong>
            <p>Keep clear of the equipment. If there’s an active fire, smoke or immediate danger, leave the area and call 911. Otherwise, have a licensed electrician assess it. Don’t use a price estimate to decide whether it’s safe.</p>
          </div>
        )}
        {service && hazard === "no" && (
          <div key={project}>
            <Field name="area" config={schema.area} />
            <Field name="scope" config={schema.scope} value={confirmed} onChange={event => setConfirmed(event.target.value)} />
            {confirmed === "standard" && fields.map(name => <Field key={name} name={name} config={schema[name]} />)}
          </div>
        )}
        <button type="submit" className={styles.button} disabled={!service || hazard !== "no" || busy}>
          {busy ? "Calculating…" : "Get my planning estimate"} <span aria-hidden="true">→</span>
        </button>
      </form>
      <section aria-labelledby="pes-result-title" className={styles.result}>
        <p className={styles.sectionMarker}>02 / Private result</p>
        <h2 id="pes-result-title">Your planning estimate</h2>
        <div aria-live="polite" aria-atomic="true">
          {!result && <p>{busy ? "Checking your job against the pricing rules…" : "Choose your project to see the likely cost or what needs an assessment first."}</p>}
          {result?.status === "offline" && <p>The calculator didn’t respond. You can try again; no request was sent to an electrician.</p>}
          {result?.status === "incomplete" && <p>Add the missing details if you know them. Don’t guess about electrical conditions.</p>}
          {result?.status === "range" && (
            <>
              <p>{result.label || service?.label}</p>
              <p className={styles.amount}>{amount}</p>
              <p>CAD before GST. A planning range, not a firm quote.</p>
              {result.scope && <p>{result.scope}</p>}
              {["prototype", "modeled"].includes(result.evidence) && <p>This range uses modeled labour and material assumptions, not verified current prices.</p>}
              {result.evidence === "invoice-and-owner" && <p>Based on historical job examples and prior assumptions, not today’s supplier prices.</p>}
            </>
          )}
          {result?.status === "review" && <p className={styles.reviewTitle}>Confirm the scope before pricing</p>}
          {notes?.length > 0 && <ul>{[...new Set(notes)].filter(x => typeof x === "string").map(note => <li key={note}>{note}</li>)}</ul>}
        </div>
        {amount && <button type="button" className={styles.download} onClick={downloadPdf}>Download private PDF</button>}
        <p className={styles.disclaimer}>No email or address is collected. The calculator doesn’t book work or publish your estimate.</p>
      </section>
    </div>
  );
}
