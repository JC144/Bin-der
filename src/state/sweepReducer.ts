import type { DirEntry, TrashResult } from '../types'

export type SwipeAction = 'keep' | 'trash'

export interface Decision {
  entry: DirEntry
  action: SwipeAction
}

export type Phase = 'intro' | 'sweeping' | 'review' | 'deleting' | 'done'

export interface DragState {
  x: number
  y: number
  dragging: boolean
}

export interface SweepState {
  phase: Phase
  root: string | null
  queue: DirEntry[]
  index: number
  decisions: Decision[]
  drag: DragState
  fling: SwipeAction | null
  expanded: boolean
  streak: number
  bestStreak: number
  freedScale: number
  streakScale: number
  /** Bytes/count of items actually moved to the Recycle Bin. */
  committedBytes: number
  committedCount: number
  trashResults: TrashResult[] | null
  notice: string | null
}

export type SweepEvent =
  | { type: 'FOLDER_FAILED'; message: string }
  | { type: 'FOLDER_LOADED'; root: string; entries: DirEntry[] }
  | { type: 'DRAG_START' }
  | { type: 'DRAG_MOVE'; x: number; y: number }
  | { type: 'DRAG_CANCEL' }
  | { type: 'COMMIT'; action: SwipeAction }
  | { type: 'ADVANCE' }
  | { type: 'POP_DECAY' }
  | { type: 'UNDO' }
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'GOTO_REVIEW' }
  | { type: 'EXIT_REVIEW' }
  | { type: 'RESTORE'; id: string }
  | { type: 'CONFIRM_TRASH' }
  | { type: 'TRASH_DONE'; results: TrashResult[] }
  | { type: 'ENTRY_SIZE'; id: string; bytes: number }
  | { type: 'RESTART' }

export const initialState: SweepState = {
  phase: 'intro',
  root: null,
  queue: [],
  index: 0,
  decisions: [],
  drag: { x: 0, y: 0, dragging: false },
  fling: null,
  expanded: false,
  streak: 0,
  bestStreak: 0,
  freedScale: 1,
  streakScale: 1,
  committedBytes: 0,
  committedCount: 0,
  trashResults: null,
  notice: null
}

const noDrag: DragState = { x: 0, y: 0, dragging: false }

// ---- derived selectors ----

export function trashDecisions(s: SweepState): Decision[] {
  return s.decisions.filter((d) => d.action === 'trash')
}

export function stagedBytes(s: SweepState): number {
  return s.committedBytes + trashDecisions(s).reduce((n, d) => n + d.entry.size, 0)
}

export function keptCount(s: SweepState): number {
  return s.decisions.filter((d) => d.action === 'keep').length
}

export function deletedCount(s: SweepState): number {
  return s.committedCount + trashDecisions(s).length
}

// ---- reducer ----

export function sweepReducer(s: SweepState, e: SweepEvent): SweepState {
  switch (e.type) {
    case 'FOLDER_FAILED':
      return { ...s, notice: e.message }

    case 'FOLDER_LOADED': {
      if (e.entries.length === 0) {
        return { ...s, root: e.root, notice: 'That folder has nothing to review.' }
      }
      return {
        ...initialState,
        phase: 'sweeping',
        root: e.root,
        queue: e.entries
      }
    }

    case 'DRAG_START': {
      if (s.phase !== 'sweeping' || s.fling || s.expanded) return s
      return { ...s, drag: { x: 0, y: 0, dragging: true } }
    }

    case 'DRAG_MOVE': {
      if (!s.drag.dragging) return s
      return { ...s, drag: { x: e.x, y: e.y, dragging: true } }
    }

    case 'DRAG_CANCEL':
      return { ...s, drag: noDrag }

    case 'COMMIT': {
      if (s.phase !== 'sweeping' || s.fling || s.index >= s.queue.length) return s
      return { ...s, fling: e.action, drag: { ...s.drag, dragging: false }, expanded: false }
    }

    case 'ADVANCE': {
      if (!s.fling) return s
      const entry = s.queue[s.index]
      if (!entry) return { ...s, fling: null, drag: noDrag }
      const decisions = [...s.decisions, { entry, action: s.fling }]
      const nextIdx = s.index + 1
      const atEnd = nextIdx >= s.queue.length
      const hasTrash = decisions.some((d) => d.action === 'trash')
      const streak = s.streak + 1
      return {
        ...s,
        index: nextIdx,
        decisions,
        fling: null,
        drag: noDrag,
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
        streakScale: 1.2,
        freedScale: s.fling === 'trash' ? 1.18 : 1,
        phase: atEnd ? (hasTrash ? 'review' : 'done') : 'sweeping'
      }
    }

    case 'POP_DECAY':
      return { ...s, streakScale: 1, freedScale: 1 }

    case 'UNDO': {
      if (s.phase === 'deleting' || s.decisions.length === 0) return s
      const decisions = s.decisions.slice(0, -1)
      return {
        ...s,
        phase: 'sweeping',
        index: Math.max(0, s.index - 1),
        decisions,
        streak: Math.max(0, s.streak - 1),
        drag: noDrag,
        fling: null,
        expanded: false,
        trashResults: null
      }
    }

    case 'OPEN': {
      if (s.phase !== 'sweeping' || s.index >= s.queue.length) return s
      return { ...s, expanded: true }
    }

    case 'CLOSE':
      return { ...s, expanded: false }

    case 'GOTO_REVIEW': {
      if (s.phase !== 'sweeping' || s.fling) return s
      return { ...s, phase: 'review', expanded: false, drag: noDrag }
    }

    case 'EXIT_REVIEW': {
      if (s.phase !== 'review') return s
      return {
        ...s,
        phase: s.index >= s.queue.length ? 'done' : 'sweeping',
        trashResults: null
      }
    }

    case 'RESTORE': {
      if (s.phase !== 'review') return s
      return {
        ...s,
        decisions: s.decisions.map((d) =>
          d.entry.id === e.id && d.action === 'trash' ? { ...d, action: 'keep' } : d
        )
      }
    }

    case 'CONFIRM_TRASH': {
      if (s.phase !== 'review' || trashDecisions(s).length === 0) return s
      return { ...s, phase: 'deleting' }
    }

    case 'TRASH_DONE': {
      if (s.phase !== 'deleting') return s
      const okIds = new Set(e.results.filter((r) => r.ok).map((r) => r.id))
      const committed = s.decisions.filter(
        (d) => d.action === 'trash' && okIds.has(d.entry.id)
      )
      const decisions = s.decisions.filter(
        (d) => !(d.action === 'trash' && okIds.has(d.entry.id))
      )
      const allOk = e.results.every((r) => r.ok)
      return {
        ...s,
        // Keep undo aligned with decisions after confirmed items leave the session.
        queue: s.queue.filter((entry) => !okIds.has(entry.id)),
        index: s.index - committed.length,
        decisions,
        committedBytes: s.committedBytes + committed.reduce((n, d) => n + d.entry.size, 0),
        committedCount: s.committedCount + committed.length,
        trashResults: e.results,
        phase: allOk ? (s.index >= s.queue.length ? 'done' : 'sweeping') : 'review'
      }
    }

    case 'ENTRY_SIZE': {
      const target = s.queue.find((en) => en.id === e.id)
      if (!target || target.size === e.bytes) return s
      const patch = (en: DirEntry): DirEntry => (en.id === e.id ? { ...en, size: e.bytes } : en)
      return {
        ...s,
        queue: s.queue.map(patch),
        decisions: s.decisions.map((d) => ({ ...d, entry: patch(d.entry) }))
      }
    }

    case 'RESTART':
      return initialState

    default:
      return s
  }
}
