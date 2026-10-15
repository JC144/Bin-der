import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { DirEntry } from '../../../../shared/types'
import GenericPreview from './GenericPreview'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const docCache = new Map<string, Promise<PDFDocumentProxy>>()

function loadPdf(path: string): Promise<PDFDocumentProxy> {
  let p = docCache.get(path)
  if (!p) {
    p = (async () => {
      // Fetch the bytes through binder:// ourselves so pdf.js never needs
      // its own transport against the custom protocol.
      const res = await fetch(window.binder.toMediaUrl(path))
      if (!res.ok) throw new Error(`binder:// responded ${res.status}`)
      const data = await res.arrayBuffer()
      return pdfjsLib.getDocument({ data }).promise
    })()
    docCache.set(path, p)
    if (docCache.size > 10) {
      const oldest = docCache.keys().next().value as string
      if (oldest !== path) docCache.delete(oldest)
    }
  }
  return p
}

function PdfPage({
  path,
  pageNo,
  width,
  onFail
}: {
  path: string
  pageNo: number
  width: number
  onFail?: () => void
}): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let live = true
    ;(async () => {
      const doc = await loadPdf(path)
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
      await page.render({ canvasContext: ctx, canvas, viewport }).promise
    })().catch(() => {
      if (live) onFail?.()
    })
    return () => {
      live = false
    }
  }, [path, pageNo, width, onFail])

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
      <PdfPage path={entry.path} pageNo={1} width={340} onFail={() => setFailed(true)} />
    </div>
  )
}

/** Scrollable multi-page view for the Open modal. */
export function PdfPages({ entry, maxPages = 12 }: { entry: DirEntry; maxPages?: number }): React.JSX.Element {
  const [numPages, setNumPages] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    loadPdf(entry.path)
      .then((doc) => live && setNumPages(Math.min(doc.numPages, maxPages)))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [entry.path, maxPages])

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
        <PdfPage key={i + 1} path={entry.path} pageNo={i + 1} width={620} />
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
