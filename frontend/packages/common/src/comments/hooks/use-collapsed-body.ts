import { useCallback, useEffect, useState } from 'react'

/** Past this, a comment is a document rather than a remark, and the
 *  thread it sits in stops being scannable. Chosen to clear the
 *  commonest shapes — a paragraph, a short list — untouched. */
export const COLLAPSED_HEIGHT = 220

export interface CollapsedBodyVM {
  /** Attach to the element that wraps the rendered body. */
  ref: (node: HTMLElement | null) => void
  /** Whether the body is taller than the limit. False until measured,
   *  so nothing flashes a control it does not need. */
  isOverflowing: boolean
  isExpanded: boolean
  toggle: () => void
  /** The height to clamp to, or undefined once it is open. */
  maxHeight: number | undefined
}

/**
 * Whether a comment is long enough to be worth folding, and whether
 * the reader has unfolded it.
 *
 * Measured rather than guessed from the character count: what makes a
 * comment long on screen is how tall it renders, and a code block, a
 * table and a wall of prose of the same length are not the same
 * height. The measurement is re-taken when the content changes and
 * when the column resizes, because both change the answer. `limit` is
 * the height to fold past, a comment's by default.
 */
export function useCollapsedBody(content: string, limit: number = COLLAPSED_HEIGHT): CollapsedBodyVM {
  const [node, setNode] = useState<HTMLElement | null>(null)
  const [isOverflowing, setOverflowing] = useState(false)
  const [isExpanded, setExpanded] = useState(false)

  useEffect(() => {
    if (!node) return
    const measure = () => setOverflowing(node.scrollHeight > limit)
    measure()

    // The column is resizable — a drawer, a split pane, a phone turned
    // sideways — and a body that fits at one width does not at
    // another.
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [node, content, limit])

  // An edit that shortens a folded comment should not leave it folded
  // with nothing to unfold.
  useEffect(() => {
    if (!isOverflowing) setExpanded(false)
  }, [isOverflowing])

  const toggle = useCallback(() => setExpanded((open) => !open), [])

  return {
    ref: setNode,
    isOverflowing,
    isExpanded,
    toggle,
    maxHeight: isExpanded || !isOverflowing ? undefined : limit,
  }
}
