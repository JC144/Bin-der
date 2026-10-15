// Generates ./fixture-folder — a deliberately messy folder to sweep in dev.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(process.cwd(), 'fixture-folder')
fs.rmSync(root, { recursive: true, force: true })
fs.mkdirSync(root, { recursive: true })

const w = (rel, data) => {
  const p = path.join(root, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
}

// --- images ---
const png1x1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
w('tiny-dot.png', Buffer.from(png1x1, 'base64'))

const svg = (hue, label) => `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="820">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${hue + 60},70%,25%)"/>
  </linearGradient></defs>
  <rect width="720" height="820" fill="url(#g)"/>
  <circle cx="360" cy="360" r="140" fill="rgba(255,255,255,.25)"/>
  <text x="360" y="700" font-family="monospace" font-size="42" fill="#fff" text-anchor="middle">${label}</text>
</svg>`
w('sunset-cliffs.svg', svg(20, 'sunset-cliffs'))
w('dog-park.svg', svg(140, 'dog park'))
w('screenshot 2026-05-02.svg', svg(260, 'screenshot'))

// --- text / code ---
w(
  'app.controller.js',
  `export class AppController {
  constructor(store, api) {
    this.store = store
    this.api = api
    this.cache = new Map()
  }

  async load(id) {
    if (this.cache.has(id)) return this.cache.get(id)
    const res = await this.api.fetch(\`/items/\${id}\`)
    this.cache.set(id, res)
    return res
  }
}
`
)
w(
  'utils.py',
  `import math
from functools import lru_cache

@lru_cache(maxsize=256)
def distance(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])

def clamp(x, lo, hi):
    return max(lo, min(hi, x))
`
)
w('notes.md', '# Notes\n\n- clean the downloads folder\n- cancel unused subscriptions\n- *finally* sort tax PDFs\n')
w('server.log', Array.from({ length: 400 }, (_, i) => `[2026-07-0${(i % 7) + 1}T09:${String(i % 60).padStart(2, '0')}] INFO request handled in ${(Math.sin(i) * 40 + 50) | 0}ms`).join('\n'))
w('data.json', JSON.stringify({ items: Array.from({ length: 20 }, (_, i) => ({ id: i, name: `item-${i}` })) }, null, 2))

// --- pdf (built with a correct xref table) ---
function makePdf(title) {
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
w('Invoice_March.pdf', makePdf('Invoice #2026-0314'))
w('Lease_Agreement.pdf', makePdf('Residential Lease Agreement'))

// --- large file (tests the >50MB name-only card) ---
w('project-backup.bin', Buffer.alloc(60 * 1024 * 1024, 7))
const bigSvg = Buffer.concat([Buffer.from(svg(300, 'huge image')), Buffer.alloc(52 * 1024 * 1024, 32)])
w('huge-render.svg', bigSvg)

// --- executables & blocked (inert stubs, never runnable content) ---
w('setup-tool.exe', Buffer.from('MZ this is only a fixture stub, not a real executable'))
w('cleanup.ps1', 'Write-Host "fixture stub"')
w('legacy-installer.bat', '@echo off\nrem fixture stub')

// --- generic / archives ---
w('project-archive.zip', Buffer.from('PK fixture stub'))
w('spreadsheet.xlsx', Buffer.from('PK fixture stub xlsx'))

// --- audio: copy small wavs from Windows if available ---
const mediaDir = 'C:/Windows/Media'
try {
  const wavs = fs
    .readdirSync(mediaDir)
    .filter((f) => f.toLowerCase().endsWith('.wav'))
    .slice(0, 2)
  wavs.forEach((f, i) => fs.copyFileSync(path.join(mediaDir, f), path.join(root, `voice-memo-${i + 1}.wav`)))
} catch {
  // no Windows media available — skip audio fixtures
}

// --- subfolders (appear as cards) ---
w('old-project/src/index.js', 'console.log("hello from the old project")\n')
w('old-project/src/helpers.js', 'export const twice = (x) => x * 2\n')
w('old-project/README.md', '# Old project\nSafe to delete, probably.\n')
w('old-project/assets/logo.svg', svg(200, 'logo'))
w('vacation-photos/beach.svg', svg(45, 'beach'))
w('vacation-photos/mountain.svg', svg(210, 'mountain'))

console.log(`Fixture created at ${root}`)
console.log(fs.readdirSync(root).map((f) => `  ${f}`).join('\n'))
