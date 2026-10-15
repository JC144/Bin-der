import fsp from 'node:fs/promises'
import path from 'node:path'
import type { DirEntry, FolderStats } from '../shared/types'
import { extOf, kindOf } from '../shared/fileKinds'

export async function listDir(root: string): Promise<DirEntry[]> {
  const dirents = await fsp.readdir(root, { withFileTypes: true })
  const entries: DirEntry[] = []
  for (const d of dirents) {
    if (d.isSymbolicLink()) continue
    const full = path.join(root, d.name)
    try {
      const st = await fsp.stat(full)
      const isDir = st.isDirectory()
      entries.push({
        name: d.name,
        path: full,
        isDir,
        size: isDir ? 0 : st.size,
        mtimeMs: st.mtimeMs,
        ext: isDir ? '' : extOf(d.name),
        kind: kindOf(d.name, isDir)
      })
    } catch {
      // unreadable entry — skip it
    }
  }
  entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  })
  return entries
}

const WALK_BUDGET_MS = 10_000
const activeWalks = new Map<string, AbortController>()

export function cancelFolderStats(p: string): void {
  activeWalks.get(path.resolve(p))?.abort()
}

export async function folderStats(target: string): Promise<FolderStats> {
  const key = path.resolve(target)
  activeWalks.get(key)?.abort()
  const ac = new AbortController()
  activeWalks.set(key, ac)

  const deadline = Date.now() + WALK_BUDGET_MS
  let bytes = 0
  let files = 0
  let dirs = 0
  let partial = false
  let processed = 0

  const walk = async (dir: string): Promise<void> => {
    if (ac.signal.aborted || Date.now() > deadline) {
      partial = true
      return
    }
    let children
    try {
      children = await fsp.readdir(dir, { withFileTypes: true })
    } catch {
      partial = true
      return
    }
    for (const c of children) {
      if (ac.signal.aborted || Date.now() > deadline) {
        partial = true
        return
      }
      if (++processed % 200 === 0) {
        await new Promise((r) => setImmediate(r))
      }
      if (c.isSymbolicLink()) continue
      const full = path.join(dir, c.name)
      if (c.isDirectory()) {
        dirs++
        await walk(full)
      } else if (c.isFile()) {
        files++
        try {
          bytes += (await fsp.stat(full)).size
        } catch {
          partial = true
        }
      }
    }
  }

  try {
    await walk(key)
  } finally {
    if (activeWalks.get(key) === ac) activeWalks.delete(key)
  }
  return { path: key, bytes, files, dirs, partial }
}
