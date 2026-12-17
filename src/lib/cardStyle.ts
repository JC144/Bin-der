import type { CSSProperties } from 'react'
import type { DragState, SwipeAction } from '../state/sweepReducer'

export const CARD_W = 420
export const CARD_H = 534

/** Drag distance (px) past which release commits the swipe. */
export const COMMIT_THRESHOLD = 110

/**
 * Positioning/transform for a card at a given stack depth.
 * Ported verbatim from the mockup's buildCard().
 */
export function cardContainerStyle(
  depth: number,
  drag: DragState,
  fling: SwipeAction | null
): CSSProperties {
  const prog = fling ? 1 : Math.min(Math.abs(drag.x) / COMMIT_THRESHOLD, 1)
  if (depth === 0) {
    if (fling) {
      const dir = fling === 'keep' ? 1 : -1
      return {
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 30,
        pointerEvents: 'none',
        transform: `translate(${dir * 140}%, -30px) rotate(${dir * 20}deg)`,
        opacity: 0,
        transition: 'transform .32s cubic-bezier(.45,.05,.35,1), opacity .32s ease'
      }
    }
    const rot = drag.x * 0.045
    return {
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 30,
      pointerEvents: 'auto',
      cursor: drag.dragging ? 'grabbing' : 'grab',
      transform: `translate(${drag.x}px, ${drag.y}px) rotate(${rot}deg)`,
      transition: drag.dragging ? 'none' : 'transform .42s cubic-bezier(.2,.8,.25,1)'
    }
  }
  const ty = depth * 20 * (1 - prog * 0.55)
  const sc = 1 - depth * 0.055 + (depth === 1 ? prog * 0.03 : 0)
  return {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 30 - depth,
    transform: `translateY(${ty}px) scale(${sc})`,
    transition: 'transform .42s cubic-bezier(.2,.8,.25,1)',
    opacity: depth >= 2 ? 0.55 + prog * 0.25 : 1
  }
}

export function stampOpacities(
  depth: number,
  drag: DragState,
  fling: SwipeAction | null
): { keep: number; del: number } {
  if (depth !== 0) return { keep: 0, del: 0 }
  if (fling) return { keep: fling === 'keep' ? 1 : 0, del: fling === 'trash' ? 1 : 0 }
  return {
    keep: Math.max(0, Math.min(drag.x / COMMIT_THRESHOLD, 1)),
    del: Math.max(0, Math.min(-drag.x / COMMIT_THRESHOLD, 1))
  }
}

/** Background tint following the drag, ported from the mockup. */
export function tintBackground(drag: DragState, fling: SwipeAction | null): string {
  const absp = Math.min(Math.abs(drag.x) / 170, 1) * 0.16
  if (fling === 'keep')
    return 'radial-gradient(700px 500px at 78% 50%, rgba(52,211,153,.16), transparent 62%)'
  if (fling === 'trash')
    return 'radial-gradient(700px 500px at 22% 50%, rgba(251,113,133,.16), transparent 62%)'
  if (drag.x > 4)
    return `radial-gradient(700px 500px at 78% 50%, rgba(52,211,153,${absp}), transparent 62%)`
  if (drag.x < -4)
    return `radial-gradient(700px 500px at 22% 50%, rgba(251,113,133,${absp}), transparent 62%)`
  return 'transparent'
}

/** Seeded pseudo-waveform for audio cards, ported from the mockup. */
export function waveBars(seedStr: string, count = 30): { height: string; opacity: number }[] {
  let seed = 0
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) % 233280
  const bars: { height: string; opacity: number }[] = []
  let x = seed || 42
  for (let i = 0; i < count; i++) {
    x = (x * 9301 + 49297) % 233280
    const h = 18 + Math.floor((x / 233280) * 82)
    bars.push({ height: h + '%', opacity: 0.45 + (x / 233280) * 0.55 })
  }
  return bars
}
