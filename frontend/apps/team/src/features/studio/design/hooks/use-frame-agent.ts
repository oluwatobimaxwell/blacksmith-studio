import { useCallback, useEffect, useRef, useState } from 'react'
import {
  envelope,
  PICK_CANCELLED,
  readAgentMessage,
  type AgentMessage,
  type SnipArea,
  type SnipAbility,
} from '@blacksmith/snip-agent/protocol'
import { originOf } from '../../utils/origin-of'
import type { FramePick } from '../utils/snip'

/** How long a snip may take before the studio stops waiting for the page. */
const SNIP_TIMEOUT_MS = 20_000
/** How long after a page loads its silence means the snip script is not on it. */
const HELLO_WAIT_MS = 2_000

/** For a page with no address of its own to follow, as one run from its HTML or an app's screen. */
const STAYS_PUT = () => {}

type Answer = Extract<AgentMessage, { type: 'snipped' | 'picked' }>

interface FrameAgentOptions {
  /** The frame runs a document of its own (`srcdoc`) rather than a site: its origin is opaque, so its messages come
   *  from `"null"` and are posted to `*`, still only to and from that frame's window. */
  isInline?: boolean
}

interface Waiting {
  resolve: (answer: Answer) => void
  reject: (error: Error) => void
  /** A snip gives up after a while; a pick waits for the reviewer. */
  timer: ReturnType<typeof setTimeout> | null
}

/**
 * The snip agent in the Design page's frame, when the test environment loads our script: whether it is there and what
 * it can do, where the page is as the reviewer clicks around, asking it to draw an area, and letting the reviewer pick
 * an element on it. The studio says hello each time the frame loads, and listens only to that frame's window at the
 * test environment's origin; a page without the script never answers, its address stays what was opened, and snips
 * fall back to sharing the tab.
 */
export function useFrameAgent(
  address: string,
  onPage: (href: string) => void = STAYS_PUT,
  { isInline = false }: FrameAgentOptions = {},
) {
  const frame = useRef<HTMLIFrameElement>(null)
  /** Where the page last said it is; null until it says, and again each time the frame loads. */
  const page = useRef<string | null>(null)
  const follow = useRef(onPage)
  follow.current = onPage
  const waiting = useRef(new Map<string, Waiting>())
  const [abilities, setAbilities] = useState<SnipAbility[] | null>(null)
  /** Where the elements the studio follows sit in the page's viewport, by selector, as the page last said. */
  const [boxes, setBoxes] = useState<Record<string, SnipArea | null>>({})
  /** The page loaded and has not said it is there within `HELLO_WAIT_MS`. */
  const [isMissing, setIsMissing] = useState(false)
  const helloTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** What its messages come from, and what the studio's are posted to. */
  const origin = isInline ? 'null' : originOf(address)
  const postTo = isInline ? '*' : origin
  const stopWaitingForHello = () => {
    if (helloTimer.current) clearTimeout(helloTimer.current)
    helloTimer.current = null
  }
  useEffect(() => stopWaitingForHello, [])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!origin || event.origin !== origin || event.source !== frame.current?.contentWindow) return
      const message = readAgentMessage(event.data)
      if (!message) return
      if (message.type === 'ready' || message.type === 'navigated') {
        if (message.type === 'ready') {
          setAbilities(Array.isArray(message.can) ? message.can : ['area'])
          stopWaitingForHello()
          setIsMissing(false)
        }
        if (page.current !== message.href) {
          page.current = message.href
          follow.current(message.href)
        }
        return
      }
      if (message.type === 'boxes') {
        setBoxes(message.boxes)
        return
      }
      const request = waiting.current.get(message.id)
      if (!request) return
      settle(message.id)
      if (message.type === 'failed') request.reject(new Error(message.reason))
      else request.resolve(message)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [origin])

  /** Forgets a request, its timer stopped; the caller answers it. */
  const settle = (id: string) => {
    const request = waiting.current.get(id)
    if (request?.timer) clearTimeout(request.timer)
    waiting.current.delete(id)
    return request
  }
  /** Every request still open ends: the page they were asked of is gone. */
  const abandon = (reason: string) => {
    for (const id of [...waiting.current.keys()]) settle(id)?.reject(new Error(reason))
  }
  useEffect(() => () => abandon('The Design page closed.'), [])

  /** Tells the page something, once it is one the snip script can answer. */
  const post = useCallback(
    (message: Parameters<typeof envelope>[0]) => {
      if (origin) frame.current?.contentWindow?.postMessage(envelope(message), postTo)
    },
    [origin, postTo],
  )
  const track = useCallback((selectors: string[]) => post({ type: 'track', selectors }), [post])
  const reveal = useCallback((selector: string) => post({ type: 'reveal', selector }), [post])

  const ask = (message: { type: 'snip'; area: SnipArea } | { type: 'pick' }, timeout: number | null) =>
    new Promise<Answer>((resolve, reject) => {
      const target = frame.current?.contentWindow
      if (!target || !origin) return reject(new Error('The page is not there.'))
      const id = crypto.randomUUID()
      const timer =
        timeout === null
          ? null
          : setTimeout(() => {
              waiting.current.delete(id)
              reject(new Error('The page took too long to draw the snip.'))
            }, timeout)
      waiting.current.set(id, { resolve, reject, timer })
      target.postMessage(envelope({ ...message, id }), postTo)
    })

  return {
    frame,
    page,
    isReady: abilities !== null,
    /** The page loaded and never said it is there: the snip script is not on it, so picking and snipping from the
     *  page itself are not on offer until it is. */
    isMissing,
    /** The page lets the reviewer pick an element on it. */
    canPick: abilities?.includes('element') === true,
    /** The page can follow elements for pins placed on them. */
    canTrack: abilities?.includes('track') === true,
    boxes,
    /** Asks the page to follow these elements and say where they sit as it scrolls and changes; none stops it. */
    track,
    /** Asks the page to scroll an element into view. */
    reveal,
    /** The frame loaded a page: whatever answered before is gone until the new page says it is there. */
    onLoad: () => {
      setAbilities(null)
      setBoxes({})
      setIsMissing(false)
      stopWaitingForHello()
      helloTimer.current = setTimeout(() => setIsMissing(true), HELLO_WAIT_MS)
      page.current = null
      abandon('The page changed.')
      post({ type: 'hello' })
    },
    snip: async (area: SnipArea) => {
      const answer = await ask({ type: 'snip', area }, SNIP_TIMEOUT_MS)
      return answer.png
    },
    /** Waits for the reviewer to click an element on the page, outlined under the pointer meanwhile. */
    pick: async (): Promise<FramePick> => {
      const answer = await ask({ type: 'pick' }, null)
      if (answer.type !== 'picked') throw new Error('The page answered something else.')
      return { png: answer.png, element: answer.element, area: answer.area }
    },
    /** Stops any pick under way; it ends as given up. */
    unpick: () => {
      for (const [id, request] of [...waiting.current.entries()]) {
        if (request.timer !== null) continue
        settle(id)
        post({ type: 'unpick', id })
        request.reject(new Error(PICK_CANCELLED))
      }
    },
  }
}

export type FrameAgent = ReturnType<typeof useFrameAgent>
