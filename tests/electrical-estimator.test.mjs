import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateElectricalProject as quote, listElectricalServices, VERSION } from "../lib/electrical-estimator/index.mjs";

const setup = { area: "calgary", scope: "standard", route: "open", distance: "5", quantity: "2", capacity: "yes",
  circuits: "2", floorArea: "750", floors: "2", sizeConfirmed: "yes", areaSqft: "1800", callHours: "1.2", supply: "equipment", load: "no", feed: "overhead", serviceLength: "5" };
test("all service definitions have an explicit safe outcome and immutable configuration", () => {
  const list = listElectricalServices();
  assert.equal(list.length, 24);
  assert.equal(new Set(list.map(x => x.id)).size, list.length);
  list[0].fields.pop();
  assert.equal(listElectricalServices()[0].fields.at(-1), "load");
  for (const s of list) {
    const r = quote({...setup,service:s.id});
    assert.equal(r.version, VERSION);
    assert.equal(r.currency, "CAD");
    assert.equal(r.demo, true);
    assert.equal(r.status, "range", s.id);
    if (r.status === "range") {
      assert.ok(r.low > 0 && r.high >= r.low);
      assert.ok(r.notes.some(note=>/not (a )?verified current|no verified current/i.test(note)));
    } else assert.equal(r.low, undefined);
  }
});

test("reference scenarios and permit administration match supported archives", () => {
  assert.deepEqual(["ev", "hottub", "panel", "service"].map(service => quote({...setup,service}).low), [1500,1800,2500,3800]);
  assert.deepEqual(["ev", "hottub"].map(service => quote({...setup,service}).high), [1725,2075]);
  assert.equal(quote({...setup,service:"receptacle"}).low,250);
  assert.equal(quote({...setup,service:"newreceptacle"}).low,800);
  const full = quote({...setup,service:"finishedRewire"});
  assert.deepEqual([full.low,full.high],[6150,9150]);
  assert.equal(quote({...setup,service:"repair"}).low,297.5);
});

test("unknown or unsupported area, scope, hazard or configuration never returns a price", () => {
  for (const change of [{area:"other"},{capacity:"no"},{hazard:true},{scope:"unsure"},{distance:"16"},{distance:""},{distance:NaN},{distance:[]},{route:"finished"},{supply:"contractor"},{load:"unsure"}]) {
    const r = quote({...setup,service:"ev",...change});
    assert.equal(r.status,"review",JSON.stringify(change));
    assert.equal(r.low,undefined);
  }
  assert.equal(quote({hazard:"yes"}).safety,true);
  assert.equal(quote({...setup,service:"finishedRewire",floors:"2.2"}).status,"review");
  assert.equal(quote({...setup,service:"finishedRewire",floorArea:"1251"}).status,"review");
});

test("input cannot override price, region or historical provenance and PII is never returned", () => {
  const known = quote({...setup,service:"ev"});
  assert.deepEqual(quote({...setup,service:"ev",address:"Private",idempotencyKey:"ignore",routeKm:80,low:1,high:2,version:"new"}),known);
  assert.equal(quote({...setup,service:"toString"}).status,"incomplete");
  assert.equal(quote(null).status,"incomplete");
});

test("modeled lanes stay separate from historical evidence and no estimate bypasses safety",()=> {
  for (const service of ["aluminumRewire","openWall","emergency","industrial","industrialEmergency","specialty"]) {
    const result = quote({...setup,service,callHours:3});
    assert.equal(result.evidence,"modeled");
    assert.equal(result.status,"range");
    assert.ok(result.low>0 && result.high>=result.low);
    assert.equal(quote({...setup,service,hazard:"yes"}).safety,true);
  }
  const emergency=quote({...setup,service:"emergency",callHours:1});
  assert.deepEqual([emergency.low,emergency.high],[350,550]);
  assert.equal(quote({...setup,service:"industrial",callHours:0}).status,"review");
});
