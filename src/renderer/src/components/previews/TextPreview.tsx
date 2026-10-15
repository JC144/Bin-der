import { useEffect, useMemo, useState } from 'react'
import hljs from 'highlight.js/lib/common'
import 'highlight.js/styles/atom-one-dark.css'
import type { DirEntry, TextHead } from '../../../../shared/types'
import { getTextHead } from '../../lib/preloader'
import GenericPreview from './GenericPreview'

const LANG_BY_EXT: Record<string, string> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  c: 'c',
  h: 'c',
  cc: 'cpp',
  cpp: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  php: 'php',
  swift: 'swift',
  sql: 'sql',
  html: 'xml',
  htm: 'xml',
  xml: 'xml',
  css: 'css',
  scss: 'scss',
  less: 'less',
  sh: 'bash',
  bash: 'bash',
  json: 'json',
  yml: 'yaml',
  yaml: 'yaml',
  md: 'markdown',
  markdown: 'markdown',
  toml: 'ini',
  ini: 'ini',
  cfg: 'ini',
  conf: 'ini'
}

const ERROR_HEAD: TextHead = { text: '', truncated: false, totalBytes: 0, isBinary: true }

export default function TextPreview({
  entry,
  full = false
}: {
  entry: DirEntry
  full?: boolean
}): React.JSX.Element {
  const [head, setHead] = useState<TextHead | null>(null)

  useEffect(() => {
    let live = true
    getTextHead(entry.path)
      .then((h) => live && setHead(h))
      .catch(() => live && setHead(ERROR_HEAD))
    return () => {
      live = false
    }
  }, [entry.path])

  const highlighted = useMemo(() => {
    if (!head || head.isBinary) return null
    const text = full ? head.text : head.text.slice(0, 6000)
    const lang = LANG_BY_EXT[entry.ext]
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(text, { language: lang }).value
      } catch {
        return null
      }
    }
    return null
  }, [head, entry.ext, full])

  if (head?.isBinary) {
    return <GenericPreview entry={entry} note="binary file · press ↓ to open" />
  }

  const preStyle: React.CSSProperties = {
    flex: 1,
    margin: 0,
    padding: full ? '22px 26px' : '16px 18px',
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: full ? 13.5 : 12.5,
    lineHeight: 1.7,
    color: '#b6c2d6',
    whiteSpace: 'pre',
    overflow: full ? 'auto' : 'hidden',
    background: 'transparent'
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#0d0f14' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px',
          borderBottom: '1px solid #1e222c',
          flex: 'none'
        }}
      >
        <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FB7185' }} />
        <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#f5c451' }} />
        <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#34D399' }} />
        <span
          style={{
            marginLeft: 8,
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 12,
            color: '#868B99',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {entry.name}
          {head?.truncated ? ' · first 64 KB' : ''}
        </span>
      </div>
      {head === null ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#4a5060',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 12,
            animation: 'ssPulse 1.4s ease-in-out infinite'
          }}
        >
          reading…
        </div>
      ) : highlighted !== null ? (
        <pre style={preStyle} dangerouslySetInnerHTML={{ __html: highlighted }} />
      ) : (
        <pre style={preStyle}>{full ? head.text : head.text.slice(0, 6000)}</pre>
      )}
    </div>
  )
}
