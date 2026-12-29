import { useLayoutEffect, useRef, type RefObject } from 'react'
import { entryOffset } from '../utils/entry-offset'

/** Keeps the reader's place when earlier messages land above the first one shown: the scroller moves down by as far as
 *  that message was pushed, as the browser does not when it is scrolled to the very top. Measured only when the first
 *  message changes, against where it stood when it became the first, so a reply streaming in below costs nothing. */
export function useKeepPlaceAbove(scroller: RefObject<HTMLDivElement | null>, firstId: string | undefined) {
  const anchor = useRef<{ id: string; offset: number } | null>(null)
  useLayoutEffect(() => {
    const node = scroller.current
    if (!node || firstId === undefined) return
    const was = anchor.current
    if (was && was.id !== firstId) {
      const offset = entryOffset(node, was.id)
      if (offset !== null) node.scrollTop += offset - was.offset
    }
    anchor.current = { id: firstId, offset: entryOffset(node, firstId) ?? 0 }
  }, [scroller, firstId])
}
