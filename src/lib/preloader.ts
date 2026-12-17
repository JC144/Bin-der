import { binder } from '../api'
import type { DirEntry, FolderStats, TextHead } from '../types'
import { LARGE_FILE_BYTES } from '../fileKinds'

const CACHE_CAP = 40

function capped<K, V>(map: Map<K, V>): void {
  while (map.size > CACHE_CAP) {
    const oldest = map.keys().next().value as K
    map.delete(oldest)
  }
}

const textCache = new Map<string, Promise<TextHead>>()

export function getTextHead(id: string): Promise<TextHead> {
  let p = textCache.get(id)
  if (!p) {
    p = binder.readTextHead(id)
    textCache.set(id, p)
    capped(textCache)
  }
  return p
}

const statsCache = new Map<string, Promise<FolderStats>>()

export function getFolderStats(id: string): Promise<FolderStats> {
  let p = statsCache.get(id)
  if (!p) {
    p = binder.folderStats(id)
    statsCache.set(id, p)
    capped(statsCache)
  }
  return p
}

const warmedImages = new Set<string>()

export function warmImage(url: string): void {
  if (warmedImages.has(url)) return
  warmedImages.add(url)
  if (warmedImages.size > CACHE_CAP * 2) warmedImages.clear()
  const img = new Image()
  img.src = url
}

/** Warm previews for the cards just past the visible stack. */
export function warmAhead(queue: DirEntry[], index: number): void {
  for (let i = index + 1; i <= index + 3 && i < queue.length; i++) {
    const entry = queue[i]
    if (entry.kind === 'image' && entry.size <= LARGE_FILE_BYTES) {
      warmImage(binder.toMediaUrl(entry.id))
    } else if (entry.kind === 'text' && entry.size <= LARGE_FILE_BYTES) {
      void getTextHead(entry.id).catch(() => undefined)
    } else if (entry.kind === 'folder') {
      void getFolderStats(entry.id).catch(() => undefined)
    }
  }
}
