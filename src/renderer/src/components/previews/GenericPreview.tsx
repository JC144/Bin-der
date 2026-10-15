import type { DirEntry } from '../../../../shared/types'

interface Props {
  entry: DirEntry
  note: string
  tone?: 'default' | 'danger'
}

/** Name-only card used for unsupported formats, executables, and large files. */
export default function GenericPreview({ entry, note, tone = 'default' }: Props): React.JSX.Element {
  const danger = tone === 'danger'
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        background: 'radial-gradient(400px 300px at 50% 40%,#20242f,#0d0f14)'
      }}
    >
      <div
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 600,
          fontSize: 44,
          color: danger ? '#8a4a56' : '#4a5060',
          letterSpacing: '.04em'
        }}
      >
        {entry.ext ? `.${entry.ext}` : entry.name.slice(0, 12)}
      </div>
      <div
        style={{
          background: danger ? 'rgba(251,113,133,.12)' : 'rgba(139,140,240,.14)',
          border: danger ? '1px solid rgba(251,113,133,.35)' : '1px solid rgba(139,140,240,.3)',
          color: danger ? '#f6a5b2' : '#b3b4f6',
          fontSize: 12,
          fontFamily: "'JetBrains Mono', monospace",
          padding: '7px 14px',
          borderRadius: 999
        }}
      >
        {note}
      </div>
    </div>
  )
}
