import test from "node:test";
import assert from "node:assert/strict";
import { indexCalgaryRows, resolveCalgaryCivicAddress as geocode } from "../lib/platinum-geocode/local-index.mjs";
const secret = "offline-fixture-never-a-real-secret-key";
const rows = [
  { address:"123 TEST RD NW", propertyId:"TESTABC", neighbourhood:"ranchlands" },
  { address:"321 FIXTURE ST NE", propertyId:"TESTDEF", neighbourhood:"coral-springs" },
  { address:"321 FIXTURE ST NE", propertyId:"TESTXYZ", neighbourhood:"coral-springs" },
  { address:"432 UNKNOWN DR SW", propertyId:"TESTQRS", neighbourhood:"not-approved" },
];
test("exact official-index style address matches only after consent, and only returns generalized geography",()=>{
  const index=indexCalgaryRows(rows,secret);
  assert.doesNotMatch(JSON.stringify(index),/FIXTURE|123 TEST|TESTABC/);
  const input={address:"  123  test rd. nw  ",index,secret,explicitConsent:true};
  const found=geocode(input);
  assert.equal(found.area,"ranchlands");
  assert.equal(found.precision,"civic-address");
  assert.match(found.propertyHash,/^[a-f0-9]{64}$/);
  for (const patch of [{explicitConsent:false},{address:"123 TEST RD"},{address:"123 REST RD NW"},{address:"321 FIXTURE ST NE"},{address:"432 UNKNOWN DR SW"},{secret:"bad"}])
    assert.equal(geocode({...input,...patch}),null);
});
