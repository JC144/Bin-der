import { useState } from 'react'

interface IntroScreenProps {
  notice: string | null
  onPickFolder: () => Promise<void>
}

export default function IntroScreen({ notice, onPickFolder }: IntroScreenProps): React.JSX.Element {
  const [busy, setBusy] = useState(false)
  const [hover, setHover] = useState(false)

  const pick = async (): Promise<void> => {
    if (busy) return
    setBusy(true)
    try {
      await onPickFolder()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 38,
        padding: 40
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
            ↓
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', maxWidth: 520 }}>
        <div
          style={{
            fontSize: 13,
            letterSpacing: '.28em',
            textTransform: 'uppercase',
            color: '#8B8CF0',
            fontWeight: 600,
            marginBottom: 14
          }}
        >
          Bin-der
        </div>
        <h1
          style={{
            fontSize: 52,
            lineHeight: 1.02,
            fontWeight: 700,
            letterSpacing: '-.02em',
            marginBottom: 16
          }}
        >
          Clean a folder,
          <br />
          one flick at a time.
        </h1>
        <p style={{ fontSize: 17, lineHeight: 1.5, color: '#868B99', maxWidth: 440, margin: '0 auto' }}>
          Review each file as a card. Flick{' '}
          <span style={{ color: '#34D399', fontWeight: 600 }}>right to keep</span>,{' '}
          <span style={{ color: '#FB7185', fontWeight: 600 }}>left to delete</span>. Nothing is
          removed until you confirm — and then it only goes to the Recycle Bin.
        </p>
      </div>

      <button
        onClick={pick}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 16,
          fontWeight: 600,
          color: '#0C0D11',
          background: '#E8EAF0',
          border: 'none',
          borderRadius: 14,
          padding: '16px 34px',
          cursor: 'pointer',
          boxShadow: '0 12px 40px -12px rgba(232,234,240,.4)',
          transition: 'transform .18s ease',
          transform: hover ? 'translateY(-2px)' : 'none',
          opacity: busy ? 0.6 : 1
        }}
      >
        {busy ? 'Opening…' : 'Choose a folder  →'}
      </button>

      {notice && (
        <div
          style={{
            color: '#f5c451',
            fontSize: 13,
            fontFamily: "'JetBrains Mono', monospace",
            animation: 'ssRise .3s ease'
          }}
        >
          {notice}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          gap: 26,
          color: '#5a5f6d',
          fontSize: 13,
          fontFamily: "'JetBrains Mono', monospace",
          marginTop: 4
        }}
      >
        <span>← / D&nbsp;&nbsp;delete</span>
        <span>→ / K&nbsp;&nbsp;keep</span>
        <span>↓&nbsp;&nbsp;open</span>
        <span>Ctrl+Z&nbsp;&nbsp;undo</span>
      </div>
    </div>
  )
}
