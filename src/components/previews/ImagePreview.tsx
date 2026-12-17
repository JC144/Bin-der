import { binder } from '../../api'
import { useState } from 'react'
import type { DirEntry } from '../../types'
import GenericPreview from './GenericPreview'

export default function ImagePreview({
  entry,
  fit = 'cover'
}: {
  entry: DirEntry
  fit?: 'cover' | 'contain'
}): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return <GenericPreview entry={entry} note="couldn't load preview · press ↓ to open" />
  }
  return (
    <img
      src={binder.toMediaUrl(entry.id)}
      draggable={false}
      onError={() => setFailed(true)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: fit,
        pointerEvents: 'none',
        background: '#0d0f14'
      }}
    />
  )
}
