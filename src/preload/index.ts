import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { BinderApi } from './api'

const api: BinderApi = {
  pickFolder: () => ipcRenderer.invoke(IPC.pickFolder),
  listDir: (root) => ipcRenderer.invoke(IPC.listDir, root),
  folderStats: (p) => ipcRenderer.invoke(IPC.folderStats, p),
  cancelFolderStats: (p) => ipcRenderer.send(IPC.cancelFolderStats, p),
  readTextHead: (p, maxBytes) => ipcRenderer.invoke(IPC.readTextHead, p, maxBytes),
  trashItems: (paths) => ipcRenderer.invoke(IPC.trashItems, paths),
  openPath: (p) => ipcRenderer.invoke(IPC.openPath, p),
  revealInExplorer: (p) => ipcRenderer.send(IPC.reveal, p),
  toMediaUrl: (p) => 'binder://media/' + encodeURIComponent(p)
}

contextBridge.exposeInMainWorld('binder', api)
