import { useEffect, useState } from 'react'
import type { DirEntry, FolderStats } from '../../../../shared/types'
import { getFolderStats } from '../../lib/preloader'
import { fmt } from '../../lib/format'

export default function FolderPreview({ entry }: { entry: DirEntry }): React.JSX.Element {
  const [stats, setStats] = useState<FolderStats | null>(null)

  useEffect(() => {
    let live = true
    getFolderStats(entry.path)
      .then((st) => live && setStats(st))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [entry.path])

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 34,
        background: 'radial-gradient(400px 300px at 50% 40%,#1c202b,#0d0f14)'
      }}
    >
      <div style={{ position: 'relative', width: 160, height: 120 }}>
        <div
          style={{
            position: 'absolute',
            left: 8,
            top: 22,
            width: 120,
            height: 84,
            borderRadius: 14,
            background: 'linear-gradient(160deg,#22252f,#191c24)',
            border: '1px solid #2c303c',
            animation: 'ssFloat2 5s ease-in-out infinite'
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 8,
            width: 120,
            height: 88,
            borderRadius: 14,
            background: 'linear-gradient(160deg,#2a2e3a,#20232c)',
            border: '1px solid #343a48',
            boxShadow: '0 24px 60px -20px rgba(0,0,0,.7)',
            animation: 'ssFloat 5s ease-in-out infinite'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -9,
              left: 16,
              width: 50,
              height: 16,
              borderRadius: '8px 8px 0 0',
              background: '#343a48'
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 16,
              borderRadius: 8,
              border: '1.5px dashed #4a5060',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              color: '#8B8CF0'
            }}
          >
            📁
          </div>
        </div>
      </div>
      {stats ? (
        <div
          style={{
            background: 'rgba(139,140,240,.14)',
            border: '1px solid rgba(139,140,240,.3)',
            color: '#b3b4f6',
            fontSize: 12,
            fontFamily: "'JetBrains Mono', monospace",
            padding: '7px 14px',
            borderRadius: 999
          }}
        >
          {stats.files.toLocaleString()} file{stats.files === 1 ? '' : 's'}
          {stats.dirs > 0 ? ` · ${stats.dirs.toLocaleString()} folder${stats.dirs === 1 ? '' : 's'}` : ''}
          {' · '}
          {fmt(stats.bytes)}
          {stats.partial ? '+' : ''}
        </div>
      ) : (
        <div
          style={{
            color: '#868B99',
            fontSize: 12,
            fontFamily: "'JetBrains Mono', monospace",
            animation: 'ssPulse 1.4s ease-in-out infinite'
          }}
        >
          calculating size…
        </div>
      )}
      <div style={{ fontSize: 12, color: '#5a5f6d', fontFamily: "'JetBrains Mono', monospace" }}>
        swiping deletes the whole folder
      </div>
    </div>
  )
}
