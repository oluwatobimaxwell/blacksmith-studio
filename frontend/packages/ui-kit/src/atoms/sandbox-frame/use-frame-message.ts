import { useCallbackRef } from '@chakra-ui/react'
import { useEffect, useRef, type RefObject } from 'react'
import { CANVAS_MESSAGE_BUDGET, CANVAS_MESSAGE_WINDOW_MS } from './constants'

/** Which messages from a frame a listener takes: those `matches` accepts, and, for a frame with an origin of its own,
 *  only those from `origin`. */
interface FrameChannel {
  matches: (data: object) => boolean
  origin?: string
}

interface Subscriber extends FrameChannel {
  frameRef: RefObject<HTMLIFrameElement | null>
  deliver: (data: unknown) => void
  /** Messages passed on in the current window, and when it opened. */
  seen: number
  windowStart: number
}

/**
 * One `message` listener for the whole page, rather than one per
 * canvas.
 *
 * `postMessage` is delivered to every listener on the window, so a
 * listener per canvas makes a thread of N canvases cost N handler calls
 * for every message any one of them sends — and the N-1 that immediately
 * fail the source check are the ones no budget can throttle, because
 * they never belonged to that frame in the first place. One listener
 * and a lookup by source window makes that cost independent of how many
 * canvases the reader has scrolled past.
 */
const subscribers = new Set<Subscriber>()
let listening = false

function dispatch(event: MessageEvent) {
  const source = event.source
  if (!source) return
  const data = event.data
  if (!data || typeof data !== 'object') return

  for (const subscriber of subscribers) {
    if (!subscriber.matches(data)) continue
    if (subscriber.origin !== undefined && event.origin !== subscriber.origin) continue
    const frame = subscriber.frameRef.current
    if (!frame || source !== frame.contentWindow) continue

    const now = performance.now()
    if (now - subscriber.windowStart > CANVAS_MESSAGE_WINDOW_MS) {
      subscriber.windowStart = now
      subscriber.seen = 0
    }
    subscriber.seen += 1
    if (subscriber.seen > CANVAS_MESSAGE_BUDGET) continue

    subscriber.deliver(data)
  }
}

function subscribe(subscriber: Subscriber): () => void {
  subscribers.add(subscriber)
  if (!listening && typeof window !== 'undefined') {
    window.addEventListener('message', dispatch)
    listening = true
  }
  return () => {
    subscribers.delete(subscriber)
    if (subscribers.size === 0 && listening) {
      window.removeEventListener('message', dispatch)
      listening = false
    }
  }
}

/**
 * The inbound half of the sandbox boundary: one validated channel from
 * one frame.
 *
 * Everything a canvas sends is hostile until proven otherwise, and this
 * is where that is decided — once, for every message type, rather than
 * per feature:
 *
 *  1. `event.source` is this exact frame's window. Any other frame on
 *     the page — including another canvas — is ignored, so one canvas
 *     cannot speak for another.
 *  2. The payload carries the agreed type and nothing is read off it
 *     until it does. What the type *means* is the caller's business;
 *     that it is addressed to them is this hook's.
 *  3. No more than `CANVAS_MESSAGE_BUDGET` messages are passed on per
 *     window. A frame can `postMessage` as fast as it likes — a hostile
 *     canvas sent 300,000 in two seconds in testing — and while the
 *     browser delivers them without trouble, a host that turned each
 *     one into React work would not survive it. Over budget the rest of
 *     the window is dropped rather than the frame being cut off for
 *     good: a canvas that is merely enthusiastic gets throttled and
 *     keeps working.
 *
 * Origin is deliberately not checked: the frame is sandboxed without
 * `allow-same-origin`, so its origin is the opaque `"null"` and there
 * is nothing meaningful to compare against. Source identity is the
 * stronger check anyway — it names the one window we will hear from.
 *
 * Note that dropping a listener would not take the channel away — any
 * framed document can call `parent.postMessage` regardless. The
 * protection is this validation, not the absence of a handler.
 */
export function useFrameMessage<T extends { type: string }>(
  frameRef: RefObject<HTMLIFrameElement | null>,
  type: T['type'],
  onMessage: ((data: T) => void) | undefined,
): void {
  useFrameChannel(frameRef, { matches: (data) => (data as { type?: unknown }).type === type }, onMessage)
}

/** The same validated channel, for messages that are not told apart by a `type`, such as the JSON-RPC an app's screen
 *  speaks, and for frames with an origin of their own, whose messages must come from it. */
export function useFrameChannel<T>(
  frameRef: RefObject<HTMLIFrameElement | null>,
  { matches, origin }: FrameChannel,
  onMessage: ((data: T) => void) | undefined,
): void {
  const handler = useCallbackRef(onMessage)
  const subscriber = useRef<Subscriber>({
    frameRef,
    matches,
    origin,
    deliver: (data) => handler(data as T),
    seen: 0,
    windowStart: 0,
  })
  subscriber.current.frameRef = frameRef
  subscriber.current.matches = matches
  subscriber.current.origin = origin

  useEffect(() => subscribe(subscriber.current), [])
}
