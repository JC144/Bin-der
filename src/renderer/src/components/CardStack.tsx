import type { PointerEvent as ReactPointerEvent } from 'react'
import type { DirEntry } from '../../../shared/types'
import { CARD_H, CARD_W } from '../lib/cardStyle'
import type { DragState, SwipeAction } from '../state/sweepReducer'
import FileCard from './FileCard'

interface CardStackProps {
  queue: DirEntry[]
  index: number
  drag: DragState
  fling: SwipeAction | null
  onCardDown: (e: ReactPointerEvent) => void
  onOpen: () => void
}

/** Renders the top card plus the next two, mounted so their previews preload. */
export default function CardStack({
  queue,
  index,
  drag,
  fling,
  onCardDown,
  onOpen
}: CardStackProps): React.JSX.Element {
  const cards: { entry: DirEntry; depth: number }[] = []
  for (let d = 0; d < 3; d++) {
    const entry = queue[index + d]
    if (entry) cards.push({ entry, depth: d })
  }
  return (
    <div style={{ position: 'relative', width: CARD_W, height: CARD_H }}>
      {cards.map(({ entry, depth }) => (
        <FileCard
          key={entry.path}
          entry={entry}
          depth={depth}
          drag={drag}
          fling={fling}
          onCardDown={onCardDown}
          onOpen={onOpen}
        />
      ))}
    </div>
  )
}
