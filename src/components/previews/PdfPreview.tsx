import { binder } from '../../api'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { DirEntry } from '../../types'
import GenericPreview from './GenericPreview'

const docCache = new Map<string, Promise<PDFDocumentProxy>>()

function loadPdf(id: string): Promise<PDFDocumentProxy> {
  let p = docCache.get(id)
  if (!p) {
    p = (async () => {
      const [pdfjsLib, res] = await Promise.all([import('pdfjs-dist'), fetch(binder.toMediaUrl(id))])
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
      if (!res.ok) throw new Error(`Media request failed (${res.status})`)
      const data = await res.arrayBuffer()
      return pdfjsLib.getDocument({ data }).promise
    })()
    docCache.set(id, p)
    if (docCache.size > 3) {
      const oldest = docCache.keys().next().value as string
      const evicted = docCache.get(oldest)
      docCache.delete(oldest)
      void evicted?.then((doc) => doc.loadingTask.destroy()).catch(() => undefined)
    }
  } else {
    docCache.delete(id)
    docCache.set(id, p)
  }
  return p
}

function PdfPage({
  id,
  pageNo,
  width,
  onFail
}: {
  id: string
  pageNo: number
  width: number
  onFail?: () => void
}): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let live = true
    let cancel: (() => void) | undefined
    ;(async () => {
      const doc = await loadPdf(id)
      if (!live || pageNo > doc.numPages) return
      const page = await doc.getPage(pageNo)
      const canvas = canvasRef.current
      if (!live || !canvas) return
      const base = page.getViewport({ scale: 1 })
      const scale = (width / base.width) * Math.min(window.devicePixelRatio, 2)
      const viewport = page.getViewport({ scale })
      canvas.width = viewport.width
      canvas.height = viewport.height
      canvas.style.width = width + 'px'
      canvas.style.height = Math.round(width * (base.height / base.width)) + 'px'
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const task = page.render({ canvasContext: ctx, canvas, viewport })
      cancel = () => task.cancel()
      await task.promise
    })().catch(() => {
      if (live) onFail?.()
    })
    return () => {
      live = false
      cancel?.()
    }
  }, [id, pageNo, width, onFail])

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: 'block',
        borderRadius: 6,
        boxShadow: '0 20px 50px -18px rgba(0,0,0,.6)',
        background: '#f6f5f1'
      }}
    />
  )
}

/** First page of the PDF inside the mockup's white-sheet frame. */
export default function PdfPreview({ entry }: { entry: DirEntry }): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])
  if (failed) {
    return <GenericPreview entry={entry} note="couldn't render pdf · press ↓ to open" />
  }
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        background: '#23252c',
        padding: 26,
        overflow: 'hidden'
      }}
    >
      <PdfPage id={entry.id} pageNo={1} width={340} onFail={onFail} />
    </div>
  )
}

/** Scrollable multi-page view for the Open modal. */
export function PdfPages({ entry, maxPages = 12 }: { entry: DirEntry; maxPages?: number }): React.JSX.Element {
  const [numPages, setNumPages] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    loadPdf(entry.id)
      .then((doc) => live && setNumPages(Math.min(doc.numPages, maxPages)))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [entry.id, maxPages])

  if (failed) {
    return <GenericPreview entry={entry} note="couldn't render pdf" />
  }
  return (
    <div
      style={{
        height: '100%',
        overflow: 'auto',
        background: '#23252c',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
        padding: 30
      }}
    >
      {Array.from({ length: numPages }, (_, i) => (
        <PdfPage key={i + 1} id={entry.id} pageNo={i + 1} width={620} />
      ))}
      {numPages === 0 && (
        <div
          style={{
            color: '#868B99',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 12,
            animation: 'ssPulse 1.4s ease-in-out infinite',
            marginTop: 40
          }}
        >
          rendering…
        </div>
      )}
    </div>
  )
}
