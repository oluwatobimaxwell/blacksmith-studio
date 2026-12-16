import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/** A message composed on one screen and sent on the next. */
export const ASK_PARAM = 'ask'

interface UseAskParamArgs {
  /** Called once per message, before it is sent, for a surface whose
   *  thread has to be minted first. */
  onAutoStart?: () => void
}

/**
 * The opening message this screen was opened with, if any.
 *
 * Three surfaces navigate to a conversation carrying a message: a
 * teammate asked something from elsewhere, a channel the same, and the
 * learning lobby handing over the concept its two mode cards were a
 * choice about. Each read the param itself and passed the result back
 * down as `autoSendOnReady`, which put the convention in three files
 * and the sending in one. It belongs here: the message is addressed to
 * the conversation, so the conversation collects it.
 *
 * Consumed on arrival — stripped from the URL as soon as it is read —
 * so it means "this was just composed", not "this route auto-sends". A
 * refresh, a copied link and the back button all arrive with nothing,
 * which is what keeps a shared URL from putting words in a thread.
 *
 * Consumed again on send, via the returned `consume`. Clearing the URL
 * is not enough on its own: the held message outlived the screen it was
 * addressed to, and `/teammate/:slug` is one route, so walking from one
 * teammate to the next kept the component *and* the message — and the
 * question asked of the first agent was re-sent to the second. Dropping
 * it once sent is what makes it a one-shot.
 *
 * **Armed per message, not per mount.** This used to hold the param in
 * `useState` at mount, which is right only if the screen remounts
 * between messages. It does not: `/learning/:specialization/topics/
 * :topicId/chat` is one route, so moving from one concept to another
 * changes a param and keeps the component. The second concept's message
 * was read into a snapshot taken before it existed, so it never sent —
 * and the lobby, having handed it over, sat on a spinner until the page
 * was reloaded. Every visit after the first was broken; the first one
 * working is what made it look intermittent.
 */
export function useAskParam({ onAutoStart }: UseAskParamArgs = {}): [string | undefined, () => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get(ASK_PARAM)

  // Held past the URL edit below, which is what makes the message
  // survive being consumed. Seeded on the first render so a screen that
  // mounts with one does not need a second pass to see it.
  const [pending, setPending] = useState<string | undefined>(raw ?? undefined)

  const startRef = useRef(onAutoStart)
  useEffect(() => {
    startRef.current = onAutoStart
  })

  useEffect(() => {
    if (!raw) return
    setPending(raw)
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete(ASK_PARAM)
        return next
      },
      { replace: true },
    )
    startRef.current?.()
  }, [raw, setSearchParams])

  const consume = useCallback(() => setPending(undefined), [])

  return [pending, consume]
}
