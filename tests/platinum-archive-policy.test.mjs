import assert from "node:assert/strict";
import test from "node:test";
import { selectPublishedCards as read } from "../lib/platinum-archive-policy.mjs";
const base = {
  approved:true, demo:false, city:"calgary", area:"ranchlands",
  service:"ev", currency:"CAD", sampleBand:"5–9", period:"2026-10",
  rateVersion:"approved-v1", low:1500, high:2200,
  customerAddress:"private", email:"private", providerId:"private",
};
const opts={enabled:true,engineActive:true,entitled:true,now:new Date("2026-12-07T12:00:00Z")};
test("only opted-in, confirmed Engine and owner-approved snapshots can render",()=>{
  const [card]=read([base],opts);
  assert.equal(card.areaLabel,"Ranchlands");
  assert.equal(card.serviceLabel,"Home EV charger installation");
  assert.doesNotMatch(JSON.stringify(card),/private|email|providerId/);
  for (const key of ["enabled","engineActive","entitled"]) assert.deepEqual(read([base],{...opts,[key]:false}),[]);
  for (const input of [{demo:true},{approved:false},{period:"2026-12"},{area:"exact-private-address"},{sampleBand:"2"},{low:1499}])
    assert.deepEqual(read([{...base,...input}],opts),[]);
});
test("suppresses overlapping city and neighbourhood evidence and repeated prices",()=>{
  assert.deepEqual(read([base,{...base,area:null}],opts),[]);
  assert.deepEqual(read([base,base],opts),[]);
  assert.deepEqual(read([base,{...base,area:"varsity",rateVersion:"different"}],opts),[]);
  assert.equal(read([base,{...base,area:"varsity"}],opts).length,2);
});
