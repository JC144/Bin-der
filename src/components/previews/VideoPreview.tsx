import { binder } from '../../api'
import type { DirEntry } from '../../types'

/** Card preview: first frame as a poster with the mockup's play-button overlay. */
export default function VideoPreview({ entry }: { entry: DirEntry }): React.JSX.Element {
  return (
    <div
      style={{
        height: '100%',
        position: 'relative',
        background: 'radial-gradient(400px 300px at 50% 40%,#20242f,#0d0f14)'
      }}
    >
      <video
        src={binder.toMediaUrl(entry.id)}
        muted
        preload="metadata"
        onLoadedMetadata={(e) => {
          // Nudge off frame 0 so we get a real poster frame.
          e.currentTarget.currentTime = 0.1
        }}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          style={{
            width: 82,
            height: 82,
            borderRadius: '50%',
            background: 'rgba(12,13,17,.45)',
            border: '1px solid rgba(255,255,255,.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)'
          }}
        >
          <div
            style={{
              width: 0,
              height: 0,
              borderLeft: '24px solid #E8EAF0',
              borderTop: '15px solid transparent',
              borderBottom: '15px solid transparent',
              marginLeft: 6
            }}
          />
        </div>
      </div>
    </div>
  )
}
