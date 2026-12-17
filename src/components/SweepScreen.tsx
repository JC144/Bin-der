import { tintBackground } from '../lib/cardStyle'
import { fmt } from '../lib/format'
import { stagedBytes, trashDecisions } from '../state/sweepReducer'
import type { SweepApi } from '../state/useSweep'
import CardStack from './CardStack'

const pillFont: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace",
  fontWeight: 600,
  fontSize: 15
}

export default function SweepScreen({ sweep }: { sweep: SweepApi }): React.JSX.Element {
  const { state, dispatch, commit, undo, openCurrent, onCardDown } = sweep
  const total = state.queue.length + state.committedCount
  const reviewed = state.index + state.committedCount
  const trashCount = trashDecisions(state).length
  const freed = stagedBytes(state)

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      {/* drag tint */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          background: tintBackground(state.drag, state.fling),
          transition: state.drag.dragging ? 'none' : 'background .3s ease'
        }}
      />

      {/* header */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          padding: '22px 30px 0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div
            style={{
              width: 34,
              height: 26,
              borderRadius: 6,
              background: 'linear-gradient(160deg,#2a2e3a,#20232c)',
              border: '1px solid #343a48',
              flex: 'none',
              position: 'relative'
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: -4,
                left: 6,
                width: 14,
                height: 6,
                borderRadius: '3px 3px 0 0',
                background: '#343a48'
              }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: 15,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 420
              }}
            >
              {state.root}
            </div>
            <div style={{ fontSize: 12, color: '#868B99', fontFamily: "'JetBrains Mono', monospace" }}>
              {total - reviewed} of {total} files left
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {trashCount > 0 && (
            <button
              onClick={() => dispatch({ type: 'GOTO_REVIEW' })}
              title="Review the removal list"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(251,113,133,.1)',
                border: '1px solid rgba(251,113,133,.3)',
                borderRadius: 999,
                padding: '8px 14px',
                cursor: 'pointer',
                color: '#FB7185'
              }}
            >
              <span style={{ fontSize: 13 }}>🗑</span>
              <span style={{ ...pillFont, color: '#f6a5b2' }}>{trashCount}</span>
              <span
                style={{
                  fontSize: 11,
                  color: '#f6a5b2',
                  textTransform: 'uppercase',
                  letterSpacing: '.08em'
                }}
              >
                review
              </span>
            </button>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(52,211,153,.1)',
              border: '1px solid rgba(52,211,153,.25)',
              borderRadius: 999,
              padding: '8px 14px',
              transform: `scale(${state.freedScale})`,
              transition: 'transform .18s cubic-bezier(.3,1.6,.5,1)'
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: '#34D399',
                textTransform: 'uppercase',
                letterSpacing: '.1em',
                fontWeight: 600
              }}
            >
              Freed
            </span>
            <span style={{ ...pillFont, color: '#4ade9a' }}>{fmt(freed)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              background: 'rgba(139,140,240,.1)',
              border: '1px solid rgba(139,140,240,.28)',
              borderRadius: 999,
              padding: '8px 14px',
              color: '#c5c6f5',
              transform: `scale(${state.streakScale})`,
              transition: 'transform .17s cubic-bezier(.3,1.6,.5,1)'
            }}
          >
            <span style={{ color: '#8B8CF0' }}>⚡</span>
            <span style={pillFont}>{state.streak}</span>
            <span
              style={{
                fontSize: 11,
                color: '#9a9bf0',
                textTransform: 'uppercase',
                letterSpacing: '.08em'
              }}
            >
              streak
            </span>
          </div>
        </div>
      </div>

      {/* progress bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          margin: '16px 30px 0',
          height: 4,
          borderRadius: 999,
          background: 'rgba(255,255,255,.06)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            height: '100%',
            borderRadius: 999,
            width: `${(reviewed / Math.max(total, 1)) * 100}%`,
            background: 'linear-gradient(90deg,#8B8CF0,#34D399)',
            transition: 'width .4s cubic-bezier(.2,.8,.25,1)'
          }}
        />
      </div>

      {/* card stage */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 13,
            fontWeight: 600,
            color: '#FB7185',
            letterSpacing: '.15em',
            textTransform: 'uppercase',
            writingMode: 'vertical-rl',
            opacity: 0.5
          }}
        >
          ← Delete
        </div>
        <div
          style={{
            position: 'absolute',
            right: 34,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 13,
            fontWeight: 600,
            color: '#34D399',
            letterSpacing: '.15em',
            textTransform: 'uppercase',
            writingMode: 'vertical-rl',
            opacity: 0.5
          }}
        >
          Keep →
        </div>

        <CardStack
          queue={state.queue}
          index={state.index}
          drag={state.drag}
          fling={state.fling}
          onCardDown={onCardDown}
          onOpen={openCurrent}
        />
      </div>

      {/* footer actions */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          padding: '0 30px 26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16
        }}
      >
        <button
          onClick={undo}
          title="Undo (Ctrl+Z)"
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: '#1c2029',
            border: '1px solid #2a2f39',
            color: state.decisions.length ? '#c5c9d4' : '#4a5060',
            fontSize: 20,
            cursor: state.decisions.length ? 'pointer' : 'default',
            transition: 'color .2s ease'
          }}
        >
          ↩
        </button>
        <button
          onClick={() => commit('trash')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 15,
            fontWeight: 600,
            color: '#FB7185',
            background: 'rgba(251,113,133,.1)',
            border: '1px solid rgba(251,113,133,.35)',
            borderRadius: 14,
            padding: '14px 26px',
            cursor: 'pointer',
            transition: 'transform .15s ease, background .15s ease'
          }}
        >
          <span style={{ fontSize: 18 }}>✕</span> Delete
        </button>
        <button
          onClick={() => commit('keep')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 15,
            fontWeight: 600,
            color: '#0C0D11',
            background: '#34D399',
            border: '1px solid #34D399',
            borderRadius: 14,
            padding: '14px 30px',
            cursor: 'pointer',
            transition: 'transform .15s ease, background .15s ease'
          }}
        >
          Keep <span style={{ fontSize: 16 }}>♥</span>
        </button>
        <button
          onClick={openCurrent}
          title="Open (↓)"
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: '#1c2029',
            border: '1px solid #2a2f39',
            color: '#c5c9d4',
            fontSize: 18,
            cursor: 'pointer'
          }}
        >
          ↓
        </button>
      </div>
    </div>
  )
}
