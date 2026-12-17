import { binder } from '../api'
import { useMemo } from 'react'
import type { DirEntry } from '../types'
import { waveBars } from '../lib/cardStyle'
import { metaLine } from './FileCard'
import ImagePreview from './previews/ImagePreview'
import TextPreview from './previews/TextPreview'
import { PdfPages } from './previews/PdfPreview'

function ModalBody({ entry }: { entry: DirEntry }): React.JSX.Element {
  const bars = useMemo(() => waveBars(entry.name, 6), [entry.name])
  switch (entry.kind) {
    case 'image':
      return <ImagePreview entry={entry} fit="contain" />
    case 'text':
      return <TextPreview entry={entry} full />
    case 'pdf':
      return <PdfPages entry={entry} />
    case 'video':
      return (
        <video
          src={binder.toMediaUrl(entry.id)}
          controls
          autoPlay={false}
          style={{ width: '100%', height: '100%', background: '#0d0f14' }}
        />
      )
    case 'audio':
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
            background: 'radial-gradient(500px 340px at 50% 45%,#20242f,#0d0f14)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 150 }}>
            {bars.map((b, i) => (
              <div
                key={i}
                style={{
                  width: 6,
                  background: '#8B8CF0',
                  borderRadius: 3,
                  height: b.height,
                  animation: `ssBars 1s ease-in-out ${i * 0.15}s infinite`,
                  transformOrigin: 'bottom'
                }}
              />
            ))}
          </div>
          <audio
            src={binder.toMediaUrl(entry.id)}
            controls
            style={{ width: 'min(480px, 80%)' }}
          />
        </div>
      )
    default:
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            background: '#0d0f14',
            fontFamily: "'JetBrains Mono', monospace",
            color: '#868B99'
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 60, color: '#4a5060' }}>
            {entry.ext ? `.${entry.ext}` : entry.name}
          </div>
          <div style={{ fontSize: 13 }}>no inline preview for this file</div>
        </div>
      )
  }
}

interface OpenModalProps {
  entry: DirEntry
  onClose: () => void
}

export default function OpenModal({ entry, onClose }: OpenModalProps): React.JSX.Element {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        background: 'rgba(6,7,10,.82)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 44,
        animation: 'ssRise .22s ease'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          maxWidth: 900,
          marginBottom: 16
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {entry.name}
          </div>
          <div
            style={{
              fontSize: 12,
              color: '#868B99',
              fontFamily: "'JetBrains Mono', monospace",
              marginTop: 3
            }}
          >
            {metaLine(entry)}
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 13,
            color: '#c5c9d4',
            background: '#22262f',
            border: '1px solid #30353f',
            borderRadius: 9,
            padding: '9px 14px',
            cursor: 'pointer',
            flex: 'none'
          }}
        >
          Close ✕
        </button>
      </div>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 900,
          height: '70vh',
          borderRadius: 18,
          overflow: 'hidden',
          background: '#191C24',
          border: '1px solid #2a2e38',
          boxShadow: '0 40px 100px -30px rgba(0,0,0,.9)'
        }}
      >
        <ModalBody entry={entry} />
      </div>
    </div>
  )
}
