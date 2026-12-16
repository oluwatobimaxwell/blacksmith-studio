import { useEffect, useRef } from 'react'

interface UseAutoSendOnReadyArgs {
  text: string | undefined
  conversationId: string | null | undefined
  isReady: boolean
  send: (text: string) => Promise<void> | void
  /** Fired right after the send is dispatched, so the caller can retire
   *  a one-shot message instead of letting it follow the user into the
   *  next conversation. */
  onSent?: () => void
}

/**
 * Send `text` once, as soon as the thread can take it.
 *
 * The guard is the message and the thread it is going to, not a bare
 * "have we fired". A boolean is only correct while the screen remounts
 * between conversations, and it does not:
 * `/learning/:specialization/topics/:topicId/chat` is one route, so
 * walking from one concept to the next changes a param and keeps the
 * component — and with it a latch that had already been thrown. The
 * first auto-send of a session worked and every one after it was
 * silently dropped, which reads as intermittent right up until you
 * notice a reload always fixes it.
 *
 * Keyed this way it also cannot double-send: the same text into the
 * same thread is one key, however many times the deps churn on the way
 * there.
 */
export function useAutoSendOnReady({ text, conversationId, isReady, send, onSent }: UseAutoSendOnReadyArgs): void {
  const sendRef = useRef(send)
  const sentCallbackRef = useRef(onSent)
  useEffect(() => {
    sendRef.current = send
    sentCallbackRef.current = onSent
  })

  const sentRef = useRef<string | null>(null)
  useEffect(() => {
    if (!text) return
    if (!conversationId) return
    if (!isReady) return
    const key = `${conversationId}::${text}`
    if (sentRef.current === key) return
    sentRef.current = key
    void sendRef.current(text)
    sentCallbackRef.current?.()
  }, [text, conversationId, isReady])
}
