import { useLayoutEffect, useRef, type RefObject } from 'react'

/** Keeps the reader's place when earlier messages land above the first one shown: the scroller moves down by what
 *  they added, as the browser does not when it is scrolled to the very top. */
export function useKeepPlaceAbove(scroller: RefObject<HTMLDivElement | null>, firstId: string | undefined) {
  const seen = useRef<{ firstId: string | undefined; height: number }>({ firstId, height: 0 })
  useLayoutEffect(() => {
    const node = scroller.current
    if (!node) return
    const was = seen.current
    if (was.firstId !== undefined && firstId !== was.firstId) node.scrollTop += node.scrollHeight - was.height
    seen.current = { firstId, height: node.scrollHeight }
  })
}
