import type { FileKind } from './types'

const IMAGE_EXTS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'
])

const TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'log', 'csv', 'json', 'xml', 'yml', 'yaml', 'toml',
  'ini', 'cfg', 'conf', 'env', 'gitignore', 'editorconfig',
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'rb', 'go', 'rs', 'java', 'kt',
  'c', 'h', 'cpp', 'hpp', 'cc', 'cs', 'php', 'swift', 'lua', 'sql',
  'html', 'htm', 'css', 'scss', 'less', 'sh', 'bash'
])

const PDF_EXTS = new Set(['pdf'])

const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', 'ogv'])

const AUDIO_EXTS = new Set(['mp3', 'wav', 'ogg', 'oga', 'm4a', 'flac', 'aac', 'weba'])

/** Never previewed, never served, never opened via openPath. */
export const BLOCKED_EXTS = new Set([
  'exe', 'dll', 'bat', 'cmd', 'ps1', 'psm1', 'psd1', 'msi', 'msix', 'msu',
  'scr', 'lnk', 'com', 'pif', 'jar', 'vbs', 'vbe', 'wsf', 'wsh', 'hta',
  'reg', 'cpl', 'sys', 'appx', 'gadget', 'inf'
])

/** Previewable files above this size show a name-only "press ↓ to open" card. */
export const LARGE_FILE_BYTES = 50 * 1024 * 1024

/** Text preview reads at most this many bytes from the head of the file. */
export const TEXT_HEAD_BYTES = 64 * 1024

export function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

export function kindOf(name: string, isDir: boolean): FileKind {
  if (isDir) return 'folder'
  const ext = extOf(name)
  if (BLOCKED_EXTS.has(ext)) return 'blocked'
  if (IMAGE_EXTS.has(ext)) return 'image'
  if (TEXT_EXTS.has(ext)) return 'text'
  if (PDF_EXTS.has(ext)) return 'pdf'
  if (VIDEO_EXTS.has(ext)) return 'video'
  if (AUDIO_EXTS.has(ext)) return 'audio'
  return 'generic'
}

/** Kinds the binder:// protocol is allowed to serve bytes for. */
export const SERVABLE_KINDS: ReadonlySet<FileKind> = new Set(['image', 'pdf', 'video', 'audio'])

/** Kinds that render a real preview inside the card (below the size cap). */
export const PREVIEWABLE_KINDS: ReadonlySet<FileKind> = new Set([
  'image', 'text', 'pdf', 'video', 'audio'
])
