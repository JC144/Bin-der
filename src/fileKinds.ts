import type { FileKind } from './types'

/** Previewable files above this size show a name-only "press ↓ to open" card. */
export const LARGE_FILE_BYTES = 50 * 1024 * 1024

/** Kinds that render a real preview inside the card (below the size cap). */
export const PREVIEWABLE_KINDS: ReadonlySet<FileKind> = new Set([
  'image', 'text', 'pdf', 'video', 'audio'
])
