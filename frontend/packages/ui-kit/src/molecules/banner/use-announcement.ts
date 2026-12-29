import { useEffect, useState } from 'react'

/** How long the spoken copy stays in the live region. Long enough for
 *  a screen reader to take it, short enough that it does not then sit
 *  in the accessibility tree as a second copy of words already on
 *  screen — someone browsing the page afterwards should meet the
 *  banner once. */
const ANNOUNCE_HOLD_MS = 1000

/**
 * Whether the live region is currently carrying the message.
 *
 * A live region announces what *changes* inside it, so one that
 * enters the document with its text already in place announces
 * nothing — some readers speak it anyway, others take it for page
 * content that was always there and stay silent. That coin flip is
 * the thing `announce` exists to settle, so the region is mounted
 * empty and the words are put in afterwards, where they read as a
 * change to a region the reader is already watching. Then they are
 * taken out again, so the page is not left holding two copies of the
 * same sentence.
 *
 * Keyed on the flag alone rather than on the words: `title` and
 * `description` are `ReactNode`, so an inline element would be a new
 * value every render and the effect would never come to rest.
 */
export function useAnnouncement(announce: boolean): boolean {
  const [isSpeaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!announce) {
      setSpeaking(false)
      return
    }
    const speak = window.setTimeout(() => setSpeaking(true), 0)
    const hush = window.setTimeout(() => setSpeaking(false), ANNOUNCE_HOLD_MS)
    return () => {
      window.clearTimeout(speak)
      window.clearTimeout(hush)
    }
  }, [announce])

  return isSpeaking
}
