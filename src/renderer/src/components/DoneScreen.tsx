import { fmt } from '../lib/format'
import { keptCount } from '../state/sweepReducer'
import type { SweepApi } from '../state/useSweep'

function Tile({
  value,
  label,
  color,
  bg,
  border
}: {
  value: string | number
  label: string
  color?: string
  bg: string
  border: string
}): React.JSX.Element {
  return (
    <div
      style={{
        width: 180,
        padding: 22,
        borderRadius: 16,
        background: bg,
        border: `1px solid ${border}`,
        textAlign: 'center'
      }}
    >
      <div
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 34,
          fontWeight: 600,
          color: color ?? '#E8EAF0'
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 12,
          color: '#868B99',
          textTransform: 'uppercase',
          letterSpacing: '.12em',
          marginTop: 6
        }}
      >
        {label}
      </div>
    </div>
  )
}

export default function DoneScreen({ sweep }: { sweep: SweepApi }): React.JSX.Element {
  const { state, dispatch, undo } = sweep
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 34,
        padding: 40,
        animation: 'ssRise .35s ease'
      }}
    >
      <div
        style={{
          width: 78,
          height: 78,
          borderRadius: 22,
          background: 'linear-gradient(160deg,#34D399,#059669)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 38,
          boxShadow: '0 20px 50px -14px rgba(52,211,153,.5)'
        }}
      >
        ✓
      </div>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-.02em', marginBottom: 10 }}>
          Folder swept.
        </h1>
        <p style={{ fontSize: 16, color: '#868B99' }}>
          You reviewed every file. Here&apos;s the damage.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Tile
          value={fmt(state.committedBytes)}
          label="reclaimed"
          color="#4ade9a"
          bg="rgba(52,211,153,.08)"
          border="rgba(52,211,153,.22)"
        />
        <Tile
          value={state.committedCount}
          label="deleted"
          color="#FB7185"
          bg="rgba(251,113,133,.08)"
          border="rgba(251,113,133,.22)"
        />
        <Tile
          value={keptCount(state)}
          label="kept"
          bg="rgba(255,255,255,.04)"
          border="rgba(255,255,255,.1)"
        />
        <Tile
          value={state.bestStreak}
          label="best streak"
          color="#b3b4f6"
          bg="rgba(139,140,240,.08)"
          border="rgba(139,140,240,.22)"
        />
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        {state.decisions.length > 0 && (
          <button
            onClick={undo}
            style={{
              fontSize: 15,
              fontWeight: 500,
              color: '#c5c9d4',
              background: '#1c2029',
              border: '1px solid #2a2f39',
              borderRadius: 13,
              padding: '14px 24px',
              cursor: 'pointer'
            }}
          >
            ↩ Undo last
          </button>
        )}
        <button
          onClick={() => dispatch({ type: 'RESTART' })}
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: '#0C0D11',
            background: '#E8EAF0',
            border: 'none',
            borderRadius: 13,
            padding: '14px 28px',
            cursor: 'pointer'
          }}
        >
          Sweep another folder
        </button>
      </div>
    </div>
  )
}
