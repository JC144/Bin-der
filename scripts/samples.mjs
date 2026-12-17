export const svg = (hue, label) => `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="820">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${hue + 60},70%,25%)"/>
  </linearGradient></defs>
  <rect width="720" height="820" fill="url(#g)"/>
  <circle cx="360" cy="360" r="140" fill="rgba(255,255,255,.25)"/>
  <text x="360" y="700" font-family="monospace" font-size="42" fill="#fff" text-anchor="middle">${label}</text>
</svg>`

export function makePdf(title) {
  const objs = []
  const content = `BT /F1 24 Tf 72 700 Td (${title}) Tj ET\nBT /F1 12 Tf 72 660 Td (Generated fixture document for Bin-der.) Tj ET`
  objs.push('<</Type/Catalog/Pages 2 0 R>>')
  objs.push('<</Type/Pages/Kids[3 0 R]/Count 1>>')
  objs.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>')
  objs.push(`<</Length ${content.length}>>stream\n${content}\nendstream`)
  objs.push('<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>')
  let pdf = '%PDF-1.4\n'
  const offsets = []
  objs.forEach((body, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xrefStart = pdf.length
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xrefStart}\n%%EOF`
  return Buffer.from(pdf, 'latin1')
}
