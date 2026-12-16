import { useEffect, useRef } from 'react'

/**
 * Fires `callback` once whenever `conversationId` resolves to a
 * non-empty value (and again on any later id change).
 *
 * The callback is ref-stabilised, so callers can pass an inline
 * function or one whose identity changes per render without
 * re-triggering the effect. Only the resolved id is a legitimate
 * trigger — anything else risks a mark-read → invalidate → re-render
 * loop on the caller's side.
 */
export function useOnConversationReady(
  conversationId: string | null | undefined,
  callback: ((conversationId: string) => void) | undefined,
): void {
  const callbackRef = useRef(callback)
  useEffect(() => {
    callbackRef.current = callback
  })
  useEffect(() => {
    if (conversationId) {
      callbackRef.current?.(conversationId)
    }
  }, [conversationId])
}
