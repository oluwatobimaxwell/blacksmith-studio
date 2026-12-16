import { useEffect, useRef } from 'react'
import { multiSelectClassNames } from '@git-diff-view/react'
import { rowNumberCell } from './row-number-cell'

/**
 * Picking lines in the unified diff from anywhere on their rows, as in a
 * file: the library follows a drag only down the narrow number column, and
 * its plus opens one line instead of starting a run. Both are handed to the
 * number cell of their row, which the library does listen to.
 */
export function usePickAcrossRows(isEnabled: boolean) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || !isEnabled) return

    const pressPlus = (e: MouseEvent) => {
      if (e.button !== 0 || !(e.target instanceof Element) || !e.target.closest('.diff-add-widget-wrapper')) return
      const cell = rowNumberCell(e.target)
      if (!cell) return
      // Kept from the plus itself, which would open one line and drop the run;
      // the number cell takes the press instead, as the start of a run.
      e.stopPropagation()
      e.preventDefault()
      cell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
    }
    const crossRow = (e: MouseEvent) => {
      if (!root.querySelector(`.${multiSelectClassNames.selecting}`)) return
      if (e.target instanceof Element && e.target.closest('.diff-line-num')) return
      rowNumberCell(e.target)?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    }

    root.addEventListener('mousedown', pressPlus, true)
    root.addEventListener('mouseover', crossRow, true)
    return () => {
      root.removeEventListener('mousedown', pressPlus, true)
      root.removeEventListener('mouseover', crossRow, true)
    }
  }, [isEnabled])

  return ref
}
