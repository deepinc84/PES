import assert from "node:assert/strict";
import test from "node:test";
import { estimateProject } from "../lib/pes-instant-quote.mjs";

const standard = { project: "ev", area: "calgary", route: "short", scope: "standard" };
test("published calculator examples use the agreed 15% allowance and CAD", () => {
  assert.deepEqual(estimateProject(standard), { status: "range", project: "Home EV charger", low: 1500, high: 1725, currency: "CAD" });
  assert.deepEqual(estimateProject({ ...standard, project: "hot-tub" }), { status: "range", project: "Hot tub hookup", low: 1800, high: 2075, currency: "CAD" });
});

test("unpriced locations, conditions and unknowns never generate a range", () => {
  for (const [field, values] of Object.entries({
    area: ["chestermere", "airdrie", "okotoks", "other"],
    route: ["long", "unsure"],
    scope: ["complex", "unsure"],
  })) {
    for (const value of values) {
      const result = estimateProject({ ...standard, [field]: value });
      assert.equal(result.status, "review");
      assert.equal(result.reasons.length, 1);
      assert.ok(!Object.hasOwn(result, "low"));
    }
  }
  assert.equal(estimateProject({ ...standard, area: "other", route: "long", scope: "unsure" }).reasons.length, 3);
});

test("missing or unrecognized values cannot generate a quote", () => {
  for (const input of [undefined, null, {}, ...Object.keys(standard).map(field => ({ ...standard, [field]: "bad" }))]) {
    assert.deepEqual(estimateProject(input), { status: "incomplete" });
  }
});

test("finished-home rewiring uses only the confirmed floor range and one administration fee", () => {
  const rewire = { project: "finished-rewire", area: "calgary", floors: "2", floorSize: "standard", scope: "standard" };
  assert.deepEqual(estimateProject(rewire), { status: "range", project: "Finished-home rewiring", low: 6150, high: 9150, currency: "CAD", kind: "rewire" });
  for (const input of [{ floors: "unsure" }, { floorSize: "unsure" }, { floorSize: "large" }, { scope: "complex" }, { area: "airdrie" }]) {
    assert.equal(estimateProject({ ...rewire, ...input }).status, "review");
  }
  assert.equal(estimateProject({ ...rewire, floors: "0" }).status, "incomplete");
});
