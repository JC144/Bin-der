import { describe, expect, it } from 'vitest'
import type { DirEntry } from '../src/shared/types'
import {
  deletedCount,
  initialState,
  keptCount,
  stagedBytes,
  sweepReducer,
  trashDecisions,
  type SweepEvent,
  type SweepState
} from '../src/renderer/src/state/sweepReducer'

function entry(name: string, size = 100, kind: DirEntry['kind'] = 'text'): DirEntry {
  return {
    name,
    path: `C:\\fixture\\${name}`,
    isDir: kind === 'folder',
    size,
    mtimeMs: 0,
    ext: 'txt',
    kind
  }
}

function run(state: SweepState, ...events: SweepEvent[]): SweepState {
  return events.reduce(sweepReducer, state)
}

function loaded(entries: DirEntry[]): SweepState {
  return sweepReducer(initialState, { type: 'FOLDER_LOADED', root: 'C:\\fixture', entries })
}

const swipe = (action: 'keep' | 'trash'): SweepEvent[] => [
  { type: 'COMMIT', action },
  { type: 'ADVANCE' }
]

describe('sweepReducer', () => {
  it('starts sweeping when a non-empty folder loads', () => {
    const s = loaded([entry('a.txt')])
    expect(s.phase).toBe('sweeping')
    expect(s.queue).toHaveLength(1)
  })

  it('stays on intro with a notice for an empty folder', () => {
    const s = sweepReducer(initialState, { type: 'FOLDER_LOADED', root: 'C:\\x', entries: [] })
    expect(s.phase).toBe('intro')
    expect(s.notice).toBeTruthy()
  })

  it('commit + advance records the decision and moves on', () => {
    const s = run(loaded([entry('a.txt', 10), entry('b.txt', 20)]), ...swipe('trash'))
    expect(s.index).toBe(1)
    expect(trashDecisions(s)).toHaveLength(1)
    expect(stagedBytes(s)).toBe(10)
    expect(s.streak).toBe(1)
  })

  it('goes to review at the end when something is staged', () => {
    const s = run(loaded([entry('a.txt'), entry('b.txt')]), ...swipe('keep'), ...swipe('trash'))
    expect(s.phase).toBe('review')
  })

  it('goes straight to done when everything was kept', () => {
    const s = run(loaded([entry('a.txt')]), ...swipe('keep'))
    expect(s.phase).toBe('done')
    expect(keptCount(s)).toBe(1)
  })

  it('undo pops the last decision and steps back', () => {
    const base = run(loaded([entry('a.txt', 10), entry('b.txt')]), ...swipe('trash'))
    const s = sweepReducer(base, { type: 'UNDO' })
    expect(s.index).toBe(0)
    expect(s.decisions).toHaveLength(0)
    expect(stagedBytes(s)).toBe(0)
    expect(s.streak).toBe(0)
  })

  it('undo works from the done screen', () => {
    const done = run(loaded([entry('a.txt')]), ...swipe('keep'))
    const s = sweepReducer(done, { type: 'UNDO' })
    expect(s.phase).toBe('sweeping')
    expect(s.index).toBe(0)
  })

  it('restore flips a staged deletion back to keep', () => {
    const review = run(loaded([entry('a.txt')]), ...swipe('trash'))
    const s = sweepReducer(review, { type: 'RESTORE', path: entry('a.txt').path })
    expect(trashDecisions(s)).toHaveLength(0)
    expect(keptCount(s)).toBe(1)
  })

  it('TRASH_DONE commits successes and keeps failures staged', () => {
    const a = entry('a.txt', 10)
    const b = entry('b.txt', 20)
    const review = run(loaded([a, b]), ...swipe('trash'), ...swipe('trash'))
    const s = run(
      review,
      { type: 'CONFIRM_TRASH' },
      {
        type: 'TRASH_DONE',
        results: [
          { path: a.path, ok: true },
          { path: b.path, ok: false, error: 'locked' }
        ]
      }
    )
    expect(s.committedBytes).toBe(10)
    expect(s.committedCount).toBe(1)
    expect(trashDecisions(s)).toHaveLength(1)
    expect(deletedCount(s)).toBe(2)
    expect(s.phase).toBe('review')
  })

  it('TRASH_DONE with all successes finishes the sweep', () => {
    const a = entry('a.txt', 10)
    const review = run(loaded([a]), ...swipe('trash'))
    const s = run(
      review,
      { type: 'CONFIRM_TRASH' },
      { type: 'TRASH_DONE', results: [{ path: a.path, ok: true }] }
    )
    expect(s.phase).toBe('done')
    expect(s.committedBytes).toBe(10)
  })

  it('ENTRY_SIZE patches queue and staged decisions', () => {
    const folder = entry('old-project', 0, 'folder')
    const review = run(loaded([folder]), ...swipe('trash'))
    const s = sweepReducer(review, { type: 'ENTRY_SIZE', path: folder.path, bytes: 5000 })
    expect(stagedBytes(s)).toBe(5000)
  })

  it('ENTRY_SIZE with an unchanged size returns the same state object', () => {
    const s = loaded([entry('a.txt', 10)])
    expect(sweepReducer(s, { type: 'ENTRY_SIZE', path: entry('a.txt').path, bytes: 10 })).toBe(s)
  })
})
