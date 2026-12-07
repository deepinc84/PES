// Pure archival budget calculator. This module is for server use; do not import
// it into a Client Component. No contact data, geocoding, booking or publishing.
export const VERSION = "PES-planning-2026-12-07-r2";
const PERMIT_ADMIN = 150;
const DRAFT_PERMIT_ALLOWANCE = 150;
const SERVICE_MINIMUM = 250;
const MAX_SQUARE_FEET = 2500;
const UNCONFIRMED = "A licensed electrician needs to confirm the scope before this tool can show a range.";
const commonCable = ["capacity", "route", "distance"];
const finishFields = ["capacity", "floors", "floorArea", "sizeConfirmed"];
const freeze = (value) => Object.freeze(value);
const definitions = freeze([
  ["ev", "Home EV charger installation", "cable", [...commonCable, "supply", "load"], "owner", 1500],
  ["hottub", "Hot tub electrical hookup", "cable", [...commonCable, "supply"], "invoice-and-owner", 1800],
  ["panel", "Electrical panel replacement", "panel", ["capacity", "circuits"], "invoice-and-owner", 2500],
  ["service", "200A electrical service upgrade", "service", ["capacity", "circuits", "feed", "serviceLength"], "invoice-and-owner", 3800],
  ["subpanel", "Garage subpanel", "subpanel", [...commonCable, "circuits"], "prototype", 1200],
  ["circuit", "Dedicated 240V circuit", "cable", commonCable, "prototype", 650],
  ["inspection", "Residential electrical inspection", "inspection", ["areaSqft"], "prototype", 350],
  ["insurance", "Insurance electrical inspection", "inspection", ["areaSqft"], "prototype", 400],
  ["thermal", "Infrared thermography survey", "thermal", ["quantity"], "prototype", 450],
  ["aluminum", "Aluminum wiring device remediation", "quantity", ["capacity", "quantity"], "prototype", 65],
  ["aluminumRewire", "Complete aluminum-to-copper rewiring", "rewire", finishFields, "modeled"],
  ["finishedRewire", "Finished-home electrical rewiring", "rewire", finishFields, "owner"],
  ["openWall", "Open-wall wiring or renovation", "openwall", finishFields, "modeled"],
  ["potlight", "Pot light installation", "quantity", ["capacity", "quantity"], "prototype", 175],
  ["fixture", "Existing light fixture replacement", "quantity", ["quantity"], "prototype", 95],
  ["newreceptacle", "New receptacle installation", "quantity", ["capacity", "quantity"], "prototype", 250],
  ["receptacle", "Existing receptacle replacement", "quantity", ["quantity"], "prototype", 65],
  ["surge", "Whole-home surge protection", "simple", ["capacity"], "prototype", 450],
  ["load", "EV load management installation", "simple", ["capacity"], "prototype", 1800],
  ["repair", "Electrical troubleshooting", "call", ["callHours"], "owner"],
  ["emergency", "Emergency electrical service", "call", ["callHours"], "modeled"],
  ["industrial", "Industrial electrical maintenance", "industrial", ["callHours"], "modeled"],
  ["industrialEmergency", "Industrial emergency electrical service", "industrial", ["callHours"], "modeled"],
  ["specialty", "Fire alarm, automation, CNC or specialty electrical", "specialty", ["callHours"], "modeled"],
].map(([id, label, kind, fields, evidence, base]) => freeze({ id, label, kind, fields: freeze([...fields]), evidence, base })));

export function listElectricalServices() {
  return definitions.map(({id, label, kind, fields, evidence}) => ({ id, label, kind, fields: [...fields], evidence }));
}

function parseNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !/^\d{1,5}(\.\d{1,2})?$/.test(value.trim())) return null;
  return Number(value.trim());
}

function isWithin(n, min, max, integer = false) {
  return n !== null && n >= min && n <= max && (!integer || Number.isInteger(n));
}

const rows = {
  inspection: "Example for a standard residential visit; repairs and specialty surveys not included.",
  insurance: "Example for a standard residential insurance report; repairs and specialty surveys not included.",
  thermal: "Example for up to four pieces of compatible equipment; remediation is not included.",
  aluminum: "Assessment must already confirm eligible devices. This is not whole-home aluminum-to-copper rewiring.",
  potlight: "Standard fixtures in accessible locations. Concealed routing, upgrades and finish restoration are not included.",
  fixture: "Like-for-like replacements with customer-supplied compatible fixtures; new wiring and added support are not included.",
  newreceptacle: "Standard devices with accessible wiring. New dedicated circuits and wall repairs are excluded.",
  receptacle: "Like-for-like replacements only. New wiring and remediation are excluded.",
  surge: "One compatible standard device. Existing electrical capacity and access must be verified by an electrician.",
  load: "One compatible standard device. The equipment and site requirements need qualified confirmation.",
  subpanel: "Standard garage subpanel, up to two circuits and an accessible route of up to 5 m.",
  circuit: "Standard compatible dedicated circuit with an accessible route of up to 5 m.",
  ev: "Standard installation and materials for an accessible route of up to 15 m. Compatible customer-supplied charger, with no load management, panel upgrade or trenching.",
  hottub: "Standard hookup and materials for an accessible route of up to 15 m. Compatible customer-supplied tub; no panel upgrade or trenching.",
  panel: "Standard replacement panel with up to 24 circuits; excludes utility/service upgrades and specialty breakers.",
  service: "Standard overhead service equipment, up to 24 circuits and 5 m of accessible service routing. Utility work is excluded.",
  finishedRewire: "Standard branch wiring at $3,000–$4,500 per affected floor plus one $150 permit administration fee. Actual municipal fees, panel upgrades, specialty systems and drywall or paint repairs are excluded.",
  repair: "Labour planning example only: $250 includes the first hour; additional labour is $95/hour in half-hour increments. Materials and repair costs are excluded.",
};

// Illustrative inputs, not market quotes or invoice observations. Labour and
// markup use Platinum's historical rate card. Material allowances are modeled.
const modeledLanes = {
  aluminumRewire: { description: "Typical finished-floor aluminum-to-copper branch rewire. Includes a modeled material allowance and one permit administration fee; utility, municipal fees, panel and finish repairs excluded.", hours:[32,48], materials:[600,1000], unit:"floor", admin:true },
  openWall: { description: "Typical branch wiring on one open, accessible floor. Includes a modeled material allowance and one permit administration fee; specialty systems, panel and municipal fees excluded.", hours:[20,36], materials:[450,800], unit:"floor", admin:true },
  emergency: { description: "Emergency callout example: historical $350 covers the first hour; $190/hour after it. Allowance covers labour/dispatch only, not parts or repair. This tool doesn’t offer dispatch.", unit:"emergency" },
  industrial: { description: "Labour-only example for a planned industrial diagnostic or maintenance visit. Production stoppage, specialized tools, travel and replacement parts are not included.", unit:"diagnostic", rate:[95,145], minimum:250 },
  industrialEmergency: { description: "Budget for initial industrial emergency callout only. Parts, lifts, shutdowns and follow-up repair excluded. This tool doesn’t offer dispatch.", unit:"emergency" },
  specialty: { description: "Initial scope and diagnostic labour only for automation, CNC or fire/life-safety systems. Not a price for installation, certification, programming or remedial work.", unit:"diagnostic", rate:[95,145], minimum:250 },
};
const range25 = (low,high) => [Math.floor(low/25)*25,Math.ceil(Math.max(low,high)/25)*25];
function modeledBudget(lane, x, service) {
  if (lane.unit === "floor") {
    const floors = parseNumber(x.floors), area = parseNumber(x.floorArea);
    if (x.sizeConfirmed !== "yes" || !isWithin(floors,1,4,true) || !isWithin(area,250,1250,true)) return null;
    const band = lane.hours.map((hours,i)=>floors*(95*hours + 1.35*lane.materials[i]) + 150);
    return range25(...band);
  }
  const hours = parseNumber(x.callHours);
  if (!isWithin(hours,1,16)) return null;
  if (lane.unit === "emergency") {
    const labour = 350 + Math.ceil((hours-1)*2)*95;
    return range25(labour, labour + 190);
  }
  return range25(Math.max(lane.minimum, Math.ceil(hours*2)*lane.rate[0]/2),
    Math.max(lane.minimum+75, Math.ceil(hours*2)*lane.rate[1]/2));
}


export function estimateElectricalProject(input) {
  const x = input && typeof input === "object" ? input : {};
  const service = definitions.find(item => item.id === x.service);
  const core = { version: VERSION, currency: "CAD", demo: true };
  if (x.hazard === true || x.hazard === "yes") {
    return { ...core, status: "review", safety: true, reason: "Move away and do not touch affected equipment. For immediate danger, smoke, fire, active arcing or shock, call emergency services. Contact an available licensed electrician." };
  }
  if (!service) return { ...core, status: "incomplete", reason: "Choose a supported electrical service." };
  const common = { ...core, service: service.id, label: service.label, evidence: service.evidence };
  const review = reason => ({ ...common, status: "review", reason });
  const incomplete = reason => ({ ...common, status: "incomplete", reason });
  if (!["calgary", "chestermere", "airdrie", "okotoks", "other"].includes(x.area)) return incomplete("Select a general area.");
  if (x.area !== "calgary") return review("Travel and local costs require a verified route and local scope. This demo does not guess mileage or regional premiums.");
  if (!["standard", "complex", "unsure"].includes(x.scope)) return incomplete("Tell us whether standard scope was confirmed.");
  if (x.scope !== "standard" || (service.fields.includes("capacity") && x.capacity !== "yes")) return review(UNCONFIRMED);

  const qty = parseNumber(x.quantity);
  const circuits = parseNumber(x.circuits);
  const distance = parseNumber(x.distance);
  const areaSqft = parseNumber(x.areaSqft);
  let low = service.base;
  let high;
  let draftPermit = false;
  if (service.fields.includes("route")) {
    const max = ["ev", "hottub"].includes(service.id) ? 15 : 5;
    if (x.route !== "open" || !isWithin(distance, 1, max)) return review("A confirmed accessible route within the standard length is required. Longer, concealed, outdoor or unknown routes need individual pricing.");
    if (["ev", "hottub"].includes(service.id) && x.supply !== "equipment") return review("The standard example requires compatible equipment supplied by the customer. Other equipment arrangements need review.");
    if (service.id === "ev" && x.load !== "no") return review("Load management needs to be ruled out by a licensed electrician for the standard EV example.");
    if (service.id === "subpanel" && !isWithin(circuits, 1, 2, true)) return review("A standard garage subpanel example covers one or two circuits.");
    draftPermit = true;
  }
  if (["panel", "service"].includes(service.kind)) {
    if (!isWithin(circuits, 1, 24, true)) return review("The standard example covers up to 24 confirmed circuits. Larger or specialty scopes need review.");
    if (service.kind === "service" && (x.feed !== "overhead" || !isWithin(parseNumber(x.serviceLength), 1, 5))) return review("The standard example covers confirmed overhead service and up to 5 m routing. Confirm utility conditions before quoting.");
    draftPermit = true;
  }
  if (service.kind === "inspection" && !isWithin(areaSqft, 500, MAX_SQUARE_FEET, true)) return review("Confirm the property size. This example covers standard homes from 500 to 2,500 sq ft.");
  if (service.kind === "inspection" && areaSqft > 2000) low += 95;
  if (service.kind === "thermal" && !isWithin(qty, 1, 4, true)) return review("A standard thermal survey covers one to four confirmed items.");
  if (service.kind === "quantity") {
    if (!isWithin(qty, 1, 20, true)) return review("A confirmed count of one to twenty is required for a standard example.");
    low *= qty;
    if (["fixture", "receptacle", "aluminum"].includes(service.id)) low = Math.max(low, SERVICE_MINIMUM);
    if (["potlight", "newreceptacle"].includes(service.id)) {
      low += PERMIT_ADMIN + DRAFT_PERMIT_ALLOWANCE;
      draftPermit = true;
    }
  }
  if (service.id === "surge") {
    // V3 component cross-check exceeds the $450 draft floor.
    low = 700;
    draftPermit = true;
  }
  if (service.id === "load") {
    // V3 component cross-check exceeds the $1,800 draft floor.
    low = 2125;
    draftPermit = true;
  }
  if (service.id === "finishedRewire") {
    const floors = parseNumber(x.floors), area = parseNumber(x.floorArea);
    if (x.sizeConfirmed !== "yes" || !isWithin(floors, 1, 4, true) || !isWithin(area, 250, 1250, true)) return review("Confirm the affected floor count and area. This example covers one to four floors of 250 to 1,250 sq ft each.");
    // Owner-confirmed package band only. Omit unverified V3 area interpolation,
    // component-cost assumptions and municipal permit amount.
    low = 3000 * floors + PERMIT_ADMIN;
    high = 4500 * floors + PERMIT_ADMIN;
  }
  if (service.id === "repair") {
    const hours = parseNumber(x.callHours);
    if (!isWithin(hours, 1, 8)) return review("Confirm a planning time between one and eight hours. Diagnosis, emergency dispatch and materials are not priced here.");
    low = SERVICE_MINIMUM + (Math.ceil((hours - 1) * 2) / 2) * 95;
    high = Math.ceil(low * 1.15 / 25) * 25;
  } else if (high === undefined && Number.isFinite(low)) {
    low = Math.ceil(low / 25) * 25;
    high = Math.round(low * 1.15 / 25) * 25;
  }

  const modeled = modeledLanes[service.id];
  if (modeled) {
    const bounds = modeledBudget(modeled, x, service);
    if (!bounds) return review(modeled.unit === "floor"
      ? "Confirm one to four affected floors of 250 to 1,250 sq ft each so the budget has a defined scope."
      : "Enter a confirmed labour allowance between one and sixteen hours. This prices initial labour only, not the full repair.");
    return { ...common, status:"range", low:bounds[0], high:bounds[1], scope:modeled.description,
      notes:["Modeled CAD planning range before GST. Not a verified current price, firm quote or booking."] };
  }
  const scope = rows[service.id];
  const evidenceText = service.evidence === "prototype"
    ? "Modeled planning price; no verified current price."
    : "Historical or owner-discussed planning assumptions; not verified current pricing.";
  const notes = [
    "Illustrative CAD budget before GST; not a binding quote, availability or booking.",
    evidenceText,
    ...(draftPermit ? ["Includes a draft permit allowance and administration where applicable; actual permit or utility costs may differ."] : []),
  ];
  return { ...common, status: "range", low, high, scope, notes };
}
