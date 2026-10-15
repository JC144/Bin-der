import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import path from 'node:path'
import { IPC } from '../shared/types'
import { BLOCKED_EXTS, extOf } from '../shared/fileKinds'
import { assertInsideRoot, setSessionRoot } from './pathGuard'
import { cancelFolderStats, folderStats, listDir } from './scan'
import { readTextHead } from './preview'
import { trashItems } from './trash'

export function registerIpc(): void {
  ipcMain.handle(IPC.pickFolder, async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return null
    const testFolder = process.env.BINDER_TEST_FOLDER
    if (testFolder) {
      setSessionRoot(testFolder)
      return path.resolve(testFolder)
    }
    const res = await dialog.showOpenDialog(win, {
      title: 'Choose a folder to sweep',
      properties: ['openDirectory']
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const root = res.filePaths[0]
    setSessionRoot(root)
    return root
  })

  ipcMain.handle(IPC.listDir, (_e, root: string) => listDir(assertInsideRoot(root)))

  ipcMain.handle(IPC.folderStats, (_e, p: string) => folderStats(assertInsideRoot(p)))

  ipcMain.on(IPC.cancelFolderStats, (_e, p: string) => {
    try {
      cancelFolderStats(assertInsideRoot(p))
    } catch {
      // outside root — nothing to cancel
    }
  })

  ipcMain.handle(IPC.readTextHead, (_e, p: string, maxBytes?: number) =>
    readTextHead(assertInsideRoot(p), maxBytes)
  )

  ipcMain.handle(IPC.trashItems, (_e, paths: string[]) => {
    if (process.env.BINDER_DRY_RUN) {
      return paths.map((p) => ({ path: p, ok: true }))
    }
    return trashItems(paths)
  })

  ipcMain.handle(IPC.openPath, (_e, p: string) => {
    const resolved = assertInsideRoot(p)
    // Defense in depth: executables are never launched, even if the renderer asks.
    if (BLOCKED_EXTS.has(extOf(path.basename(resolved)))) {
      shell.showItemInFolder(resolved)
      return 'blocked: revealed in Explorer instead'
    }
    return shell.openPath(resolved)
  })

  ipcMain.on(IPC.reveal, (_e, p: string) => {
    try {
      shell.showItemInFolder(assertInsideRoot(p))
    } catch {
      // outside root — refuse silently
    }
  })
}
