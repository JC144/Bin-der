import { binder } from '../api'
import { LARGE_FILE_BYTES } from '../fileKinds'
import type { DirEntry } from '../types'
import { fmt, KIND_LABEL } from '../lib/format'
import { trashDecisions } from '../state/sweepReducer'
import type { SweepApi } from '../state/useSweep'

const KIND_GLYPH: Record<string, string> = {
  image: '🖼',
  text: '📄',
  pdf: '📕',
  video: '🎬',
  audio: '🎧',
  folder: '📁',
  blocked: '⚙',
  generic: '📦'
}

function Thumb({ entry }: { entry: DirEntry }): React.JSX.Element {
  if (entry.kind === 'image' && entry.size <= LARGE_FILE_BYTES) {
    return (
      <img
        src={binder.toMediaUrl(entry.id)}
        style={{
          width: 44,
          height: 44,
          borderRadius: 8,
          objectFit: 'cover',
          background: '#0d0f14',
          flex: 'none'
        }}
      />
    )
  }
  return (
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 8,
        background: '#0f1116',
        border: '1px solid #23272f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 18,
        flex: 'none'
      }}
    >
      {KIND_GLYPH[entry.kind] ?? '📦'}
    </div>
  )
}

export default function RemovalReview({ sweep }: { sweep: SweepApi }): React.JSX.Element {
  const { state, dispatch } = sweep
  const deleting = state.phase === 'deleting'
  const rows = trashDecisions(state)
  const totalBytes = rows.reduce((n, d) => n + d.entry.size, 0)
  const errorById = new Map(
    (state.trashResults ?? []).filter((r) => !r.ok).map((r) => [r.id, r.error ?? 'Unknown error'])
  )
  const hasFailures = errorById.size > 0
  const canGoBack = state.index < state.queue.length && !deleting

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '48px 40px 32px',
        animation: 'ssRise .3s ease'
      }}
    >
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 26 }}>
        <div
          style={{
            width: 62,
            height: 62,
            borderRadius: 18,
            background: 'rgba(251,113,133,.08)',
            border: '1px solid rgba(251,113,133,.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26
          }}
        >
          🗑
        </div>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em' }}>
            {hasFailures ? 'Some items resisted.' : 'Ready to sweep?'}
          </h1>
          <p style={{ fontSize: 14, color: '#868B99', marginTop: 4 }}>
            {rows.length === 0
              ? 'Nothing left on the removal list.'
              : `${rows.length} item${rows.length === 1 ? '' : 's'} · ${fmt(totalBytes)} will move to the Recycle Bin.`}
          </p>
        </div>
      </div>

      {/* list */}
      <div
        style={{
          width: 'min(680px, 100%)',
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          paddingRight: 4
        }}
      >
        {rows.map(({ entry }) => {
          const error = errorById.get(entry.id)
          return (
            <div
              key={entry.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: '#191C24',
                border: error ? '1px solid rgba(251,113,133,.4)' : '1px solid #2a2e38',
                borderRadius: 14,
                padding: '12px 14px',
                opacity: deleting ? 0.75 : 1,
                animation: deleting ? 'ssPulse 1.2s ease-in-out infinite' : undefined
              }}
            >
              <Thumb entry={entry} />
              <div style={{ minWidth: 0, flex: 1 }}>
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
                    color: error ? '#f6a5b2' : '#868B99',
                    fontFamily: "'JetBrains Mono', monospace",
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {error
                    ? `couldn't delete — ${error}`
                    : `${fmt(entry.size)} · ${KIND_LABEL[entry.kind] ?? 'File'}`}
                </div>
              </div>
              <button
                onClick={() => dispatch({ type: 'RESTORE', id: entry.id })}
                disabled={deleting}
                title="Keep this file after all"
                style={{
                  flex: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#34D399',
                  background: 'rgba(52,211,153,.08)',
                  border: '1px solid rgba(52,211,153,.25)',
                  borderRadius: 10,
                  padding: '8px 14px',
                  cursor: deleting ? 'default' : 'pointer'
                }}
              >
                ↩ Keep
              </button>
            </div>
          )
        })}
        {rows.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: '#5a5f6d',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 13,
              padding: '40px 0'
            }}
          >
            you kept everything ♥
          </div>
        )}
      </div>

      {/* footer */}
      <div style={{ display: 'flex', gap: 14, marginTop: 24 }}>
        {canGoBack && (
          <button
            onClick={() => dispatch({ type: 'EXIT_REVIEW' })}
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
            ← Back to sweeping
          </button>
        )}
        {rows.length === 0 ? (
          <button
            onClick={() => dispatch({ type: 'EXIT_REVIEW' })}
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
            {state.index >= state.queue.length ? 'Finish ✓' : 'Continue →'}
          </button>
        ) : (
          <button
            onClick={() => dispatch({ type: 'CONFIRM_TRASH' })}
            disabled={deleting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 15,
              fontWeight: 600,
              color: '#FB7185',
              background: 'rgba(251,113,133,.1)',
              border: '1px solid rgba(251,113,133,.35)',
              borderRadius: 13,
              padding: '14px 28px',
              cursor: deleting ? 'default' : 'pointer'
            }}
          >
            {deleting ? (
              <>
                <span
                  style={{
                    width: 16,
                    height: 16,
                    border: '2px solid rgba(251,113,133,.3)',
                    borderTopColor: '#FB7185',
                    borderRadius: '50%',
                    animation: 'ssSpin .7s linear infinite'
                  }}
                />
                Sweeping…
              </>
            ) : hasFailures ? (
              <>Retry {rows.length} item{rows.length === 1 ? '' : 's'}</>
            ) : (
              <>
                <span style={{ fontSize: 18 }}>✕</span> Move {rows.length} item
                {rows.length === 1 ? '' : 's'} to Recycle Bin
              </>
            )}
          </button>
        )}
        {hasFailures && !deleting && (
          <button
            onClick={() => dispatch({ type: 'EXIT_REVIEW' })}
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
            Skip failed →
          </button>
        )}
      </div>
    </div>
  )
}
