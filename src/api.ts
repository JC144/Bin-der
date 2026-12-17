import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import type { DirEntry, FolderStats, TextHead, TrashResult } from './types'

export const binder = {
  pickFolder: () => invoke<{ root: string; entries: DirEntry[] } | null>('pick_folder'),
  folderStats: (id: string) => invoke<FolderStats>('folder_stats', { id }),
  readTextHead: (id: string) => invoke<TextHead>('read_text_head', { id }),
  trashItems: (ids: string[]) => invoke<TrashResult[]>('trash_items', { ids }),
  openItem: (id: string) => invoke<void>('open_item', { id }),
  toMediaUrl: (id: string) => convertFileSrc(id, 'binder')
}
