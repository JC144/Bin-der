import type { DirEntry, FolderStats, TextHead, TrashResult } from '../shared/types'

/** The complete privileged surface exposed to the renderer as window.binder. */
export interface BinderApi {
  pickFolder(): Promise<string | null>
  listDir(root: string): Promise<DirEntry[]>
  folderStats(path: string): Promise<FolderStats>
  cancelFolderStats(path: string): void
  readTextHead(path: string, maxBytes?: number): Promise<TextHead>
  trashItems(paths: string[]): Promise<TrashResult[]>
  openPath(path: string): Promise<string>
  revealInExplorer(path: string): void
  toMediaUrl(path: string): string
}
