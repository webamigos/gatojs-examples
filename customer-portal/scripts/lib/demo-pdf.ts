const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

function pdfText(text: string): string {
  return text.replace(/[\\()]/g, "\\$&");
}

export function createDemoPdf(title: string, lines: string[]): Uint8Array {
  const text = [
    `BT /F1 20 Tf 60 760 Td (${pdfText(title)}) Tj ET`,
    ...lines.map(
      (line, index) =>
        `BT /F1 12 Tf 60 ${720 - index * 20} Td (${pdfText(line)}) Tj ET`,
    ),
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let file = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10, "0");
  });
  const size = objects.length + 1;
  const table = file.length;
  file += [
    `xref\n0 ${size}\n0000000000 65535 f \n`,
    ...offsets.map((offset) => `${offset} 00000 n \n`),
    `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`,
  ].join("");
  return new TextEncoder().encode(file);
}
