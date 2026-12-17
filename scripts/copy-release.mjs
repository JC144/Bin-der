import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import config from '../src-tauri/tauri.conf.json' with { type: 'json' }

const metadata = execFileSync('cargo', ['metadata', '--format-version', '1', '--no-deps'], {
  cwd: 'src-tauri',
  encoding: 'utf8'
})
const build = join(JSON.parse(metadata).target_directory, 'release')
const installer = `${config.productName}_${config.version}_x64-setup.exe`
const artifacts = [
  [join('bundle', 'nsis', installer), 'setup'],
  ['bin-der.exe', 'portable']
]

mkdirSync('release', { recursive: true })
for (const [file, variant] of artifacts) {
  const destination = join('release', `bin-der_${config.version}_x64-${variant}.exe`)
  copyFileSync(join(build, file), destination)
  console.log(`Copied ${destination}`)
}
