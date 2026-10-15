import type { PointerEvent as ReactPointerEvent } from 'react'
import type { DirEntry } from '../../../shared/types'
import { LARGE_FILE_BYTES, PREVIEWABLE_KINDS } from '../../../shared/fileKinds'
import { CARD_H, CARD_W, cardContainerStyle, stampOpacities } from '../lib/cardStyle'
import { fmt, KIND_LABEL } from '../lib/format'
import type { DragState, SwipeAction } from '../state/sweepReducer'
import ImagePreview from './previews/ImagePreview'
import TextPreview from './previews/TextPreview'
import PdfPreview from './previews/PdfPreview'
import VideoPreview from './previews/VideoPreview'
import AudioPreview from './previews/AudioPreview'
import FolderPreview from './previews/FolderPreview'
import GenericPreview from './previews/GenericPreview'

export function CardPreview({ entry }: { entry: DirEntry }): React.JSX.Element {
  if (entry.kind === 'folder') return <FolderPreview entry={entry} />
  if (entry.kind === 'blocked') {
    return <GenericPreview entry={entry} tone="danger" note="executable · never previewed · ↓ shows in Explorer" />
  }
  if (PREVIEWABLE_KINDS.has(entry.kind) && entry.size > LARGE_FILE_BYTES) {
    return <GenericPreview entry={entry} note="large file · press ↓ to open" />
  }
  switch (entry.kind) {
    case 'image':
      return <ImagePreview entry={entry} />
    case 'text':
      return <TextPreview entry={entry} />
    case 'pdf':
      return <PdfPreview entry={entry} />
    case 'video':
      return <VideoPreview entry={entry} />
    case 'audio':
      return <AudioPreview entry={entry} />
    default:
      return <GenericPreview entry={entry} note="not previewable · press ↓ to open" />
  }
}

export function metaLine(entry: DirEntry): string {
  if (entry.kind === 'folder') {
    return entry.size > 0 ? `${fmt(entry.size)} · Folder` : 'Folder'
  }
  return `${fmt(entry.size)} · ${KIND_LABEL[entry.kind] ?? 'File'}`
}

interface FileCardProps {
  entry: DirEntry
  depth: number
  drag: DragState
  fling: SwipeAction | null
  onCardDown: (e: ReactPointerEvent) => void
  onOpen: () => void
}

const stampBase: React.CSSProperties = {
  position: 'absolute',
  top: 22,
  fontFamily: "'Space Grotesk', sans-serif",
  fontWeight: 700,
  fontSize: 30,
  letterSpacing: '.04em',
  padding: '8px 18px',
  borderRadius: 12,
  zIndex: 5,
  pointerEvents: 'none'
}

export default function FileCard({
  entry,
  depth,
  drag,
  fling,
  onCardDown,
  onOpen
}: FileCardProps): React.JSX.Element {
  const containerStyle = cardContainerStyle(depth, drag, fling)
  const stamps = stampOpacities(depth, drag, fling)

  return (
    <div style={containerStyle}>
      <div
        onPointerDown={depth === 0 ? onCardDown : undefined}
        style={{
          position: 'relative',
          width: CARD_W,
          height: CARD_H,
          borderRadius: 22,
          background: '#191C24',
          border: '1px solid #2a2e38',
          boxShadow: '0 40px 90px -30px rgba(0,0,0,.8)',
          overflow: 'hidden',
          userSelect: 'none',
          display: 'flex',
          flexDirection: 'column',
          touchAction: 'none'
        }}
      >
        <div
          style={{
            ...stampBase,
            right: 22,
            color: '#34D399',
            border: '3px solid #34D399',
            transform: 'rotate(12deg)',
            opacity: stamps.keep
          }}
        >
          KEEP
        </div>
        <div
          style={{
            ...stampBase,
            left: 22,
            color: '#FB7185',
            border: '3px solid #FB7185',
            transform: 'rotate(-12deg)',
            opacity: stamps.del
          }}
        >
          DELETE
        </div>

        <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#0f1116' }}>
          <CardPreview entry={entry} />
        </div>

        <div
          style={{
            flex: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 16px',
            borderTop: '1px solid #23272f',
            background: '#171a21'
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13.5,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {entry.name}
            </div>
            <div
              style={{
                fontSize: 11.5,
                color: '#868B99',
                fontFamily: "'JetBrains Mono', monospace",
                marginTop: 2
              }}
            >
              {metaLine(entry)}
            </div>
          </div>
          <button
            onClick={onOpen}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              flex: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              color: '#c5c9d4',
              background: '#22262f',
              border: '1px solid #30353f',
              borderRadius: 9,
              padding: '8px 12px',
              cursor: 'pointer'
            }}
          >
            Open ↓
          </button>
        </div>
      </div>
    </div>
  )
}
