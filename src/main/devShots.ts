import type { BrowserWindow } from 'electron'
import { app } from 'electron'
import fsp from 'node:fs/promises'
import path from 'node:path'

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

/**
 * Dev-only smoke harness: when BINDER_SCREENSHOT_DIR is set (together with
 * BINDER_TEST_FOLDER and BINDER_DRY_RUN), drives the whole sweep flow with
 * synthetic input and saves a screenshot of every screen, then quits.
 * Never active in normal use.
 */
export function runDevShots(win: BrowserWindow): void {
  const dir = process.env.BINDER_SCREENSHOT_DIR
  if (!dir) return

  const js = (code: string): Promise<unknown> => win.webContents.executeJavaScript(code, true)
  const key = (k: string): Promise<unknown> =>
    js(`window.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true })); 0`)
  const shot = async (name: string): Promise<void> => {
    win.webContents.invalidate() // force a fresh composite even when occluded
    await sleep(150)
    const img = await win.webContents.capturePage()
    await fsp.writeFile(path.join(dir, `${name}.png`), img.toPNG())
  }
  const clickButton = (needle: string): Promise<unknown> =>
    js(
      `[...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(needle)}))?.click(); 0`
    )

  win.webContents.once('did-finish-load', async () => {
    try {
      await fsp.mkdir(dir, { recursive: true })
      await sleep(1500)
      await shot('1-intro')

      await clickButton('Choose a folder')
      await sleep(2500)

      // walk the whole queue, screenshotting every card
      for (let i = 0; i < 40; i++) {
        const atEnd = await js(
          `document.body.textContent.includes('Ready to sweep?') || document.body.textContent.includes('Folder swept')`
        )
        if (atEnd) break
        await shot(`card-${String(i).padStart(2, '0')}`)
        if (i === 7) {
          // PDF card by fixture order — exercise the Open modal
          await key('ArrowDown')
          await sleep(1500)
          await shot('modal-pdf')
          await key('Escape')
          await sleep(400)
        }
        await key(i % 2 === 0 ? 'ArrowLeft' : 'ArrowRight')
        await sleep(550)
      }
      await sleep(800)
      await shot('5-review')

      await clickButton('Recycle Bin')
      await sleep(1500)
      await shot('6-done')

      // security probe: binder:// must refuse paths outside the session root
      // and blocked/text kinds inside it
      const probe = await js(`(async () => {
        const status = async (u) => { try { return (await fetch(u)).status } catch (err) { return String(err) } }
        return {
          outsideRoot: await status('binder://media/' + encodeURIComponent('C:\\\\Windows\\\\notepad.exe')),
          exeInRoot: await status('binder://media/' + encodeURIComponent(${JSON.stringify(
            path.join(process.env.BINDER_TEST_FOLDER ?? '', 'setup-tool.exe')
          )})),
          textInRoot: await status('binder://media/' + encodeURIComponent(${JSON.stringify(
            path.join(process.env.BINDER_TEST_FOLDER ?? '', 'notes.md')
          )})),
          imageInRoot: await status('binder://media/' + encodeURIComponent(${JSON.stringify(
            path.join(process.env.BINDER_TEST_FOLDER ?? '', 'tiny-dot.png')
          )}))
        }
      })()`)
      console.log('[devShots] security probe:', JSON.stringify(probe))
    } catch (err) {
      console.error('[devShots]', err)
    } finally {
      await sleep(300)
      app.quit()
    }
  })
}
