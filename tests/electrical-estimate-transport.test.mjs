import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/electrical-estimate/route.js";
import { buildEstimatePdf } from "../app/instant-quote/estimate-pdf.mjs";

const req = (body, headers={}) => new Request("https://pt-electrical.com/api/electrical-estimate/", {
  method: "POST",
  headers: { "content-type": "application/json", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});

test("only slim non-PII requests, no cache; hazard answer required even at server", async () => {
  const input = { service: "receptacle", area: "calgary", scope: "standard", quantity: 2 };
  const result = await POST(req({ ...input, hazard: "no" }));
  assert.equal(result.headers.get("cache-control"),"no-store");
  assert.equal((await result.json()).status,"range");
  assert.equal((await (await POST(req(input))).json()).safety,true);
  for (const garbage of [
    [], { ...input, email: "private@example.test" }, { ...input, quantity: { number: 2 } },
    '{"__proto__":{},"service":"receptacle"}', { ...input, quantity: "x".repeat(5000) },
  ]) assert.equal((await POST(req(garbage))).status,400);
  assert.equal((await POST(req(input,{"sec-fetch-site":"cross-site"}))).status,403);
  assert.equal((await POST(req(input,{"content-type":"text/plain"}))).status,415);
});

test("download is an ASCII PDF with offsets, no input PII or executable actions", () => {
  const pdf = buildEstimatePdf({
    label: "Light fixture (existing)", amount: "$250 to $300", version: "p1",
    notes:["What’s included: standard work; see a licensed electrician."],
  });
  assert.ok(pdf.startsWith("%PDF-1.4"));
  assert.match(pdf,/Light fixture \\\(existing\\\)/);
  assert.ok(!/\/JavaScript|\/AA|\/OpenAction|https?:|@/.test(pdf));
  assert.ok(/^[\x00-\x7f]+$/.test(pdf));
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(xref,xref+4),"xref");
  const offsets = pdf.slice(xref).match(/^\d{10} 00000 n /gm);
  offsets.forEach((line,i)=>assert.equal(pdf.slice(parseInt(line.slice(0,10)),parseInt(line.slice(0,10))+7),`${i+1} 0 obj`));
});
