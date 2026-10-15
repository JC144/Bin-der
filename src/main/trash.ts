import { shell } from 'electron'
import fsp from 'node:fs/promises'
import type { TrashResult } from '../shared/types'
import { isInsideRoot } from './pathGuard'

/**
 * Move items to the Recycle Bin one at a time so a single failure
 * (locked file, permissions) never aborts the whole batch.
 */
export async function trashItems(paths: string[]): Promise<TrashResult[]> {
  const results: TrashResult[] = []
  for (const p of paths) {
    if (!isInsideRoot(p)) {
      results.push({ path: p, ok: false, error: 'Path outside of session folder' })
      continue
    }
    try {
      await fsp.access(p)
    } catch {
      results.push({ path: p, ok: false, error: 'File no longer exists' })
      continue
    }
    try {
      await shell.trashItem(p)
      results.push({ path: p, ok: true })
    } catch (err) {
      results.push({ path: p, ok: false, error: err instanceof Error ? err.message : String(err) })
    }
  }
  return results
}
