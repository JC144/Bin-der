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
  id: string
  isDir: boolean
  /** Bytes. 0 for folders until folderStats resolves. */
  size: number
  mtimeMs: number
  ext: string
  kind: FileKind
}

export interface FolderStats {
  id: string
  bytes: number
  files: number
  dirs: number
  /** True when the walk was cancelled, timed out, or hit unreadable entries. */
  partial: boolean
}

export interface TrashResult {
  id: string
  ok: boolean
  error?: string
}

export interface TextHead {
  text: string
  truncated: boolean
  totalBytes: number
  isBinary: boolean
}
