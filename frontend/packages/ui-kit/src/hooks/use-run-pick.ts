import { useCallback, useEffect, useState } from 'react'

type Phase = 'idle' | 'dragging' | 'open'

interface Run {
  anchor: number
  head: number
  phase: Phase
}

const NONE: Run = { anchor: 0, head: 0, phase: 'idle' }

/**
 * A run of lines picked from a gutter, as on GitHub: press a line and drag to
 * take a run, or shift-press to stretch the last pick. Letting go opens what
 * was picked. Lines are whatever numbers the caller counts them by.
 */
export function useRunPick() {
  const [run, setRun] = useState<Run>(NONE)
  const isDragging = run.phase === 'dragging'

  useEffect(() => {
    if (!isDragging) return
    const finish = () => setRun((was) => ({ ...was, phase: 'open' }))
    window.addEventListener('mouseup', finish)
    return () => window.removeEventListener('mouseup', finish)
  }, [isDragging])

  const isPicking = run.phase !== 'idle'
  const from = Math.min(run.anchor, run.head)
  const to = Math.max(run.anchor, run.head)
  return {
    isPicking,
    /** Let go: what was picked is open to act on. */
    isOpen: run.phase === 'open',
    /** The first and last line picked; meaningful only while picking. */
    from,
    to,
    /** Pressing a line; with shift, the last pick stretches to it. Stable. */
    press: useCallback(
      (line: number, extend: boolean) =>
        setRun((was) =>
          extend && was.phase !== 'idle'
            ? { ...was, head: line, phase: 'open' }
            : { anchor: line, head: line, phase: 'dragging' },
        ),
      [],
    ),
    /** The pointer crossing a line while the press is held. Stable. */
    enter: useCallback(
      (line: number) => setRun((was) => (was.phase === 'dragging' ? { ...was, head: line } : was)),
      [],
    ),
    isPicked: (line: number) => isPicking && line >= from && line <= to,
    close: useCallback(() => setRun(NONE), []),
  }
}
