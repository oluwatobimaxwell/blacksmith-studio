import { useMemo } from 'react'
import { useRunPick } from '../../../hooks/use-run-pick'

/** Lines picked in a code viewer, 1-based and inclusive, with their text. */
export interface CodeLineRange {
  start: number
  end: number
  code: string
}

/** Picking lines of code from the gutter, as on GitHub, with the text of the lines picked. */
export function useLineSelection(code: string, firstLineNumber: number) {
  const pick = useRunPick()
  const { isPicking, from, to } = pick
  const range = useMemo<CodeLineRange | null>(() => {
    if (!isPicking) return null
    const lines = code.split('\n').slice(from - firstLineNumber, to - firstLineNumber + 1)
    return { start: from, end: to, code: lines.join('\n') }
  }, [isPicking, from, to, code, firstLineNumber])

  return {
    range,
    isOpen: pick.isOpen,
    pressLine: pick.press,
    enterLine: pick.enter,
    isPicked: pick.isPicked,
    close: pick.close,
  }
}

export type LineSelection = ReturnType<typeof useLineSelection>
