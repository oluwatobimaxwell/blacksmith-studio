import { useLayoutEffect, useRef } from 'react'

/**
 * Where the thread sits as messages arrive. A message added at the end
 * scrolls to it; older messages added at the top keep the reader where
 * they were, by moving the scroll by exactly the height that was added.
 *
 * Runs after every render, not only when the ends change, so the height
 * it subtracts is the one just before the older page landed rather than
 * one taken before a reply streamed in or an image loaded.
 *
 * Decided by which end changed rather than by a flag set before loading
 * older history: a reply landing while the older page is in flight used
 * to spend that flag, and the thread jumped.
 */
export function useThreadScroll(messages: readonly { id: string }[]) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const seen = useRef({ first: '', last: '', height: 0 })

  const first = messages[0]?.id ?? ''
  const last = messages[messages.length - 1]?.id ?? ''

  // After every render, not only when the ends change: the height to
  // compensate by is the one from the render just before the older page.
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const prev = seen.current
    if (last !== prev.last) {
      bottomRef.current?.scrollIntoView({ behavior: prev.last ? 'smooth' : 'auto', block: 'end' })
    } else if (first !== prev.first && scroller && prev.height) {
      scroller.scrollTop += scroller.scrollHeight - prev.height
    }
    seen.current = { first, last, height: scroller?.scrollHeight ?? 0 }
  })

  return { scrollRef, bottomRef }
}
