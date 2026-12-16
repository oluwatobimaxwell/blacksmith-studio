import { useCallback, useEffect, useRef, useState } from 'react'

interface Options<T> {
  items: T[]
  onCommit: (item: T, event: React.KeyboardEvent) => void
}

/**
 * A single moving index over the flattened result list.
 *
 * Grouping is drawn, not navigated: ↓ from the last row of one family
 * lands on the first row of the next without the reader ever having
 * to step over a heading. Wraps at both ends, because a list that
 * silently stops moving reads as a stuck key.
 */
export function useListNavigation<T>({ items, onCommit }: Options<T>) {
  const [index, setIndex] = useState(0)
  const previousLength = useRef(items.length)

  // Results change under the cursor on every keystroke. Snapping back
  // to the top is the only honest position — holding the old index
  // would leave the highlight on a row that is now something else.
  useEffect(() => {
    if (items.length !== previousLength.current) {
      previousLength.current = items.length
      setIndex(0)
    }
  }, [items.length])

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!items.length) return
      const last = items.length - 1

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setIndex((current) => (current >= last ? 0 : current + 1))
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setIndex((current) => (current <= 0 ? last : current - 1))
        return
      }
      if (event.key === 'Home') {
        event.preventDefault()
        setIndex(0)
        return
      }
      if (event.key === 'End') {
        event.preventDefault()
        setIndex(last)
        return
      }
      if (event.key === 'Enter') {
        const item = items[index]
        if (!item) return
        event.preventDefault()
        onCommit(item, event)
      }
    },
    [items, index, onCommit],
  )

  return { index, setIndex, onKeyDown }
}
