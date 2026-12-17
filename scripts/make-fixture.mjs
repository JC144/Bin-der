// Generates ./fixture-folder — a deliberately messy folder to sweep in dev.
import fs from 'node:fs'
import { svg, makePdf } from './samples.mjs'
import path from 'node:path'

const requested = path.resolve(process.cwd(), 'fixture-folder')
// Never erase a previously created folder or a user's files.
const root = fs.existsSync(requested) ? fs.mkdtempSync(requested + '-') : requested
if (root === requested) fs.mkdirSync(root)

const w = (rel, data) => {
  const p = path.join(root, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, data)
}

// --- images ---
const png1x1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
w('tiny-dot.png', Buffer.from(png1x1, 'base64'))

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
