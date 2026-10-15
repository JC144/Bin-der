import { net, protocol } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { kindOf, SERVABLE_KINDS } from '../shared/fileKinds'
import { isInsideRoot } from './pathGuard'

/** Must run before app.whenReady(). */
export function registerBinderScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'binder',
      privileges: {
        standard: true,
        secure: true,
        stream: true,
        supportFetchAPI: true,
        corsEnabled: true
      }
    }
  ])
}

/**
 * binder://media/<encodeURIComponent(absolutePath)>
 * Serves bytes only for image/pdf/video/audio files inside the session root.
 * net.fetch on a file:// URL forwards Range headers, so video/audio seeking works.
 */
export function registerBinderProtocol(): void {
  protocol.handle('binder', async (req) => {
    // The renderer's origin differs from binder://, so fetch() (used by the
    // PDF preview) is a CORS request — responses must carry ACAO. Only this
    // app can resolve the binder scheme, so '*' exposes nothing new.
    const deny = (status: number): Response =>
      new Response(null, { status, headers: { 'Access-Control-Allow-Origin': '*' } })
    try {
      const url = new URL(req.url)
      if (url.host !== 'media') return deny(404)
      const p = decodeURIComponent(url.pathname.replace(/^\/+/, ''))
      const resolved = path.resolve(p)
      if (!isInsideRoot(resolved)) return deny(403)
      if (!SERVABLE_KINDS.has(kindOf(path.basename(resolved), false))) {
        return deny(403)
      }
      const res = await net.fetch(pathToFileURL(resolved).toString(), { headers: req.headers })
      const headers = new Headers(res.headers)
      headers.set('Access-Control-Allow-Origin', '*')
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
    } catch {
      return deny(400)
    }
  })
}
