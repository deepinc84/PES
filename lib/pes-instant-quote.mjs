export const projectTypes = [
  { value: "ev", label: "Home EV charger", starting: 1500 },
  { value: "hot-tub", label: "Hot tub hookup", starting: 1800 },
  { value: "finished-rewire", label: "Finished-home rewiring" },
];
export const areas = [
  { value: "calgary", label: "Calgary (including Forest Lawn)" },
  { value: "chestermere", label: "Chestermere" },
  { value: "airdrie", label: "Airdrie" },
  { value: "okotoks", label: "Okotoks" },
  { value: "other", label: "Other location" },
];

export function estimateProject(input = {}) {
  const { project, area, route, scope, floors, floorSize } = input || {};
  const selected = projectTypes.find(({ value }) => value === project);
  const rewire = project === "finished-rewire";
  if (!selected || !areas.some(({ value }) => value === area)
      || (rewire ? !["1", "2", "3", "4", "unsure"].includes(floors) || !["standard", "large", "unsure"].includes(floorSize) : !["short", "long", "unsure"].includes(route))
      || !["standard", "complex", "unsure"].includes(scope)) {
    return { status: "incomplete" };
  }
  const reasons = [];
  if (area !== "calgary") reasons.push("Travel and local requirements need a separate estimate.");
  if (!rewire && route === "long") reasons.push("The route is longer than the standard 15 m example.");
  if (!rewire && route === "unsure") reasons.push("The route length is not known.");
  if (rewire && floors === "unsure") reasons.push("Confirm how many floors are being rewired.");
  if (rewire && floorSize !== "standard") reasons.push("Confirm affected floor size before pricing. This example covers 250 to 1,250 sq ft per affected floor.");
  if (scope !== "standard") reasons.push("An electrician needs to confirm the scope and any additional work.");
  if (reasons.length) return { status: "review", project: selected.label, reasons };
  if (rewire) {
    const count = Number(floors);
    return { status: "range", project: selected.label, low: count * 3000 + 150, high: count * 4500 + 150, currency: "CAD", kind: "rewire" };
  }
  const low = selected.starting;
  return { status: "range", project: selected.label, low, high: Math.round(low * 1.15 / 25) * 25, currency: "CAD" };
}
