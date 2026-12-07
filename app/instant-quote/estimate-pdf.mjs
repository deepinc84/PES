const canonical = (value) => String(value ?? "")
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-")
  .replace(/[^\x20-\x7e]/g, " ");
const esc = (s) => canonical(s).replace(/[\\()]/g, "\\$&");

function wrap(s, max = 80) {
  const words = canonical(s).trim().split(/\s+/);
  const lines = [];
  let row = "";
  for (const word of words) {
    if (row && row.length + word.length + 1 > max) {
      lines.push(row);
      row = "";
    }
    row += (row ? " " : "") + word;
  }
  return [...lines, row];
}

export function buildEstimatePdf({ label, amount, notes, version }) {
  // Compose a one-page ASCII PDF with byte-exact offsets and no metadata, IDs or addresses.
  const parts = [
    "Planning estimate - not a quote or booking",
    "Project: " + label,
    "Planning range: " + amount + " CAD, before GST",
    "Rate version: " + version,
    "",
    ...notes,
    "Site conditions, materials, municipal fees and utility work can change the price.",
    "Confirm prices and scope with a licensed electrician.",
  ].flatMap(s => wrap(s)).slice(0, 37);
  const stream = [
    "BT /F1 19 Tf 50 739 Td (Platinum Electrical Services) Tj",
    "/F1 11 Tf 16 TL 0 -38 Td",
    ...parts.map(line => "(" + esc(line) + ") Tj T*"),
    "ET\n",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "endstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((object, i) => {
    offsets.push(pdf.length);
    pdf += (i+1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xref = pdf.length;
  pdf += "xref\n0 6\n0000000000 65535 f \n" + offsets.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("");
  return pdf + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
}
