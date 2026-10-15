import { useCallback, useEffect, useReducer, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { LARGE_FILE_BYTES, PREVIEWABLE_KINDS } from '../../../shared/fileKinds'
import { COMMIT_THRESHOLD } from '../lib/cardStyle'
import { getFolderStats, warmAhead } from '../lib/preloader'
import {
  initialState,
  sweepReducer,
  trashDecisions,
  type SweepEvent,
  type SweepState,
  type SwipeAction
} from './sweepReducer'

export interface SweepApi {
  state: SweepState
  dispatch: React.Dispatch<SweepEvent>
  commit: (action: SwipeAction) => void
  undo: () => void
  openCurrent: () => void
  onCardDown: (e: ReactPointerEvent) => void
  pickAndLoadFolder: () => Promise<void>
}

const FLING_MS = 300
const POP_MS = 180

export function useSweep(): SweepApi {
  const [state, dispatch] = useReducer(sweepReducer, initialState)
  const stateRef = useRef(state)
  stateRef.current = state
  const startRef = useRef({ x: 0, y: 0 })

  const commit = useCallback((action: SwipeAction) => {
    const s = stateRef.current
    if (s.phase !== 'sweeping' || s.fling || s.expanded || s.index >= s.queue.length) return
    dispatch({ type: 'COMMIT', action })
    window.setTimeout(() => {
      dispatch({ type: 'ADVANCE' })
      window.setTimeout(() => dispatch({ type: 'POP_DECAY' }), POP_MS)
    }, FLING_MS)
  }, [])

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), [])

  const openCurrent = useCallback(() => {
    const s = stateRef.current
    if (s.phase !== 'sweeping' || s.fling) return
    const entry = s.queue[s.index]
    if (!entry) return
    if (entry.kind === 'blocked') {
      window.binder.revealInExplorer(entry.path)
      return
    }
    if (entry.kind === 'folder' || entry.kind === 'generic') {
      void window.binder.openPath(entry.path)
      return
    }
    if (PREVIEWABLE_KINDS.has(entry.kind) && entry.size > LARGE_FILE_BYTES) {
      void window.binder.openPath(entry.path)
      return
    }
    dispatch({ type: 'OPEN' })
  }, [])

  const onCardDown = useCallback((e: ReactPointerEvent) => {
    const s = stateRef.current
    if (s.phase !== 'sweeping' || s.fling || s.expanded) return
    startRef.current = { x: e.clientX, y: e.clientY }
    dispatch({ type: 'DRAG_START' })
  }, [])

  const pickAndLoadFolder = useCallback(async () => {
    const root = await window.binder.pickFolder()
    if (!root) return
    const entries = await window.binder.listDir(root)
    dispatch({ type: 'FOLDER_LOADED', root, entries })
  }, [])

  // Global pointer + keyboard handling (ported from the mockup).
  useEffect(() => {
    const onMove = (e: PointerEvent): void => {
      if (!stateRef.current.drag.dragging) return
      dispatch({
        type: 'DRAG_MOVE',
        x: e.clientX - startRef.current.x,
        y: (e.clientY - startRef.current.y) * 0.32
      })
    }
    const onUp = (): void => {
      const s = stateRef.current
      if (!s.drag.dragging) return
      const dx = s.drag.x
      if (dx > COMMIT_THRESHOLD) commit('keep')
      else if (dx < -COMMIT_THRESHOLD) commit('trash')
      else dispatch({ type: 'DRAG_CANCEL' })
    }
    const onKey = (e: KeyboardEvent): void => {
      const s = stateRef.current
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault()
        undo()
        return
      }
      if (s.expanded) {
        if (e.key === 'Escape') dispatch({ type: 'CLOSE' })
        return
      }
      if (s.phase === 'review') {
        if (e.key === 'Escape' && s.index < s.queue.length) dispatch({ type: 'EXIT_REVIEW' })
        return
      }
      if (s.phase !== 'sweeping') return
      if (e.key === 'ArrowRight' || e.key === 'k' || e.key === 'K') {
        e.preventDefault()
        commit('keep')
      } else if (e.key === 'ArrowLeft' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        commit('trash')
      } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault()
        openCurrent()
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('keydown', onKey)
    }
  }, [commit, undo, openCurrent])

  // Warm previews for upcoming cards and resolve folder sizes for the
  // current window so the "Freed" counter includes swiped folders.
  useEffect(() => {
    if (state.phase !== 'sweeping') return
    warmAhead(state.queue, state.index)
    for (let i = state.index; i <= state.index + 3 && i < state.queue.length; i++) {
      const entry = state.queue[i]
      if (entry.kind === 'folder' && entry.size === 0) {
        getFolderStats(entry.path)
          .then((st) => dispatch({ type: 'ENTRY_SIZE', path: st.path, bytes: st.bytes }))
          .catch(() => undefined)
      }
    }
  }, [state.phase, state.queue, state.index])

  // Execute the staged deletions when the user confirms.
  useEffect(() => {
    if (state.phase !== 'deleting') return
    let live = true
    const paths = trashDecisions(state).map((d) => d.entry.path)
    window.binder
      .trashItems(paths)
      .then((results) => {
        if (live) dispatch({ type: 'TRASH_DONE', results })
      })
      .catch(() => {
        if (live) {
          dispatch({
            type: 'TRASH_DONE',
            results: paths.map((p) => ({ path: p, ok: false, error: 'Unexpected error' }))
          })
        }
      })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase])

  return { state, dispatch, commit, undo, openCurrent, onCardDown, pickAndLoadFolder }
}
