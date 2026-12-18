import { useLayoutEffect, useState } from 'react'
import type { PlusView } from '../utils/plus-view'

/** Where the `+` menu's picker sits beside its list: level with the line that opened it, raised only as far as it must
 *  be to end no lower than the list does. */
export function useFlyoutTop(view: PlusView) {
  // Kept as state: the menu draws in a portal, a moment after it opens.
  const [list, listRef] = useState<HTMLDivElement | null>(null)
  const [flyout, flyoutRef] = useState<HTMLDivElement | null>(null)
  const [top, setTop] = useState<number | null>(null)

  useLayoutEffect(() => {
    if (!list || !flyout) return
    const place = () => {
      const row = list.querySelector<HTMLElement>('[aria-expanded="true"]')
      // Opened by typing, on no line of the list: their feet in line.
      if (!row) return setTop(null)
      const rowTop = row.getBoundingClientRect().top - list.getBoundingClientRect().top
      setTop(Math.min(rowTop - ROW_INSET_PX, list.offsetHeight - flyout.offsetHeight))
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(flyout)
    return () => observer.disconnect()
  }, [view, list, flyout])

  return { listRef, flyoutRef, top }
}

/** The picker's own padding above its first line, so that line meets the one that opened it. */
const ROW_INSET_PX = 4
