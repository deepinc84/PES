import { estimateElectricalProject } from "../../../lib/electrical-estimator/index.mjs";

export const dynamic = "force-dynamic";

const allowedFields = new Set("service area scope hazard capacity route distance quantity floors floorArea sizeConfirmed circuits areaSqft callHours supply load feed serviceLength".split(" "));
const noStore = { "Cache-Control": "no-store" };
const maxBytes = 4096;

async function readBody(req) {
  if (!req.body || Number(req.headers.get("content-length")) > maxBytes) return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let length = 0;
  let raw = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      return null;
    }
    raw += decoder.decode(value, { stream: true });
  }
  return JSON.parse(raw + decoder.decode());
}

export async function POST(req) {
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return Response.json({ status: "invalid" }, { status: 415, headers: noStore });
  }
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ status: "invalid" }, { status: 403, headers: noStore });
  }
  let input;
  try {
    input = await readBody(req);
  } catch {
    // Do not log raw input. This endpoint accepts planning factors only.
  }
  if (!input || Object.getPrototypeOf(input) !== Object.prototype ||
      Object.entries(input).some(([key, val]) => !allowedFields.has(key) ||
        (typeof val !== "number" && (typeof val !== "string" || val.length > 50)))) {
    return Response.json({ status: "invalid" }, { status: 400, headers: noStore });
  }
  const result = estimateElectricalProject(input.hazard === "no" ? input : { ...input, hazard: "yes" });
  return Response.json(result, { headers: noStore });
}
