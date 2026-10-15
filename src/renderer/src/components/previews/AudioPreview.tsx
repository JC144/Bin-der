import { useMemo } from 'react'
import type { DirEntry } from '../../../../shared/types'
import { waveBars } from '../../lib/cardStyle'

/** Card preview: the mockup's seeded pseudo-waveform + play circle (decorative). */
export default function AudioPreview({ entry }: { entry: DirEntry }): React.JSX.Element {
  const bars = useMemo(() => waveBars(entry.name), [entry.name])
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 26,
        background: 'radial-gradient(400px 300px at 50% 45%,#1c2029,#0d0f14)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 120 }}>
        {bars.map((b, i) => (
          <div
            key={i}
            style={{
              width: 5,
              borderRadius: 3,
              background: '#8B8CF0',
              height: b.height,
              opacity: b.opacity
            }}
          />
        ))}
      </div>
      <div
        style={{
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: '#8B8CF0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          style={{
            width: 0,
            height: 0,
            borderLeft: '18px solid #0C0D11',
            borderTop: '11px solid transparent',
            borderBottom: '11px solid transparent',
            marginLeft: 5
          }}
        />
      </div>
    </div>
  )
}
