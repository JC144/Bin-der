import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { makePdf, svg } from './samples.mjs'

const target = path.resolve('src-tauri/target')
const folder = fs.mkdtempSync(path.join(target, 'smoke-'))
// One second of silence, 8 kHz 8-bit mono PCM. No system media dependency.
const wav = Buffer.alloc(8044, 128)
wav.write('RIFF', 0)
wav.writeUInt32LE(8036, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(8000, 24)
wav.writeUInt32LE(8000, 28)
wav.writeUInt16LE(1, 32)
wav.writeUInt16LE(8, 34)
wav.write('data', 36)
wav.writeUInt32LE(8000, 40)
const samples = {
  '01 sample.svg': svg(130, 'Hello'),
  '02 résumé.pdf': makePdf('Sample invoice'),
  '03 notes.md': '# Review this text',
  '04 sound.wav': wav
}
for (const [name, content] of Object.entries(samples)) {
  fs.writeFileSync(path.join(folder, name), content)
}
const result = spawnSync(path.join(target, 'debug/bin-der.exe'), [], {
  env: { ...process.env, BINDER_DRY_RUN: '1', BINDER_TEST_FOLDER: folder, BINDER_SMOKE: '1' },
  encoding: 'utf8',
  timeout: 60000,
  windowsHide: true
})
if (result.error) throw result.error
if (result.status !== 0 || !result.stdout.includes('SWEEP:ok')) {
  throw new Error(result.stderr + result.stdout || 'WebView2 integration test failed')
}
for (const [name, content] of Object.entries(samples)) {
  const file = path.join(folder, name)
  if (!fs.readFileSync(file).equals(Buffer.from(content))) throw new Error('Dry run changed ' + name)
  fs.unlinkSync(file)
}
fs.rmdirSync(folder)
console.log('WebView2 sweep passed. All four sample files were unchanged before test cleanup.')
