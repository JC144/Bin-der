export type FileKind =
  | 'image'
  | 'text'
  | 'pdf'
  | 'video'
  | 'audio'
  | 'folder'
  | 'blocked'
  | 'generic'

export interface DirEntry {
  name: string
  path: string
  isDir: boolean
  /** Bytes. 0 for folders until folderStats resolves. */
  size: number
  mtimeMs: number
  ext: string
  kind: FileKind
}

export interface FolderStats {
  path: string
  bytes: number
  files: number
  dirs: number
  /** True when the walk was cancelled, timed out, or hit unreadable entries. */
  partial: boolean
}

export interface TrashResult {
  path: string
  ok: boolean
  error?: string
}

export interface TextHead {
  text: string
  truncated: boolean
  totalBytes: number
  isBinary: boolean
}

export const IPC = {
  pickFolder: 'dialog:pick-folder',
  listDir: 'fs:list-dir',
  folderStats: 'fs:folder-stats',
  cancelFolderStats: 'fs:folder-stats-cancel',
  readTextHead: 'fs:read-text-head',
  trashItems: 'shell:trash-items',
  openPath: 'shell:open-path',
  reveal: 'shell:reveal'
} as const
