import { captureArea } from './capture-area'
import { describeElement } from './describe-element'
import { startElementPicker } from './element-picker'
import { revealElement, trackBoxes } from './track-boxes'
import { visibleArea } from './visible-area'
import { envelope, PICK_CANCELLED, readStudioMessage, type AgentMessage } from './protocol'
import { watchAddress } from './watch-address'

interface Args {
  /** The page's own window. */
  page: Window
  /** The studios it answers. */
  allowed: Set<string>
  /** Draws an area as a PNG; the page's own DOM by default. */
  capture?: typeof captureArea
  /** Calls back when the page's address changes; the browser's own by default. */
  watch?: typeof watchAddress
  /** Lets the reviewer pick an element on the page; outlined under the pointer by default. */
  pick?: typeof startElementPicker
  /** Follows elements' boxes on the page as it scrolls and changes; the page's own by default. */
  track?: typeof trackBoxes
}

/**
 * Answers the studio framing this page: it says it is here on starting and whenever the studio says hello, says where
 * the page has gone as the reviewer clicks around, draws the areas it asks for, and lets the reviewer pick an element,
 * drawn and described. It follows the elements the studio pins comments on, telling it their boxes as they move, and
 * scrolls one into view when asked. It answers only its parent, and
 * only when that parent's origin is allowed, and posts back to that origin alone. Until the studio has spoken, what it
 * says unasked goes to each allowed origin, which the browser delivers only to a parent that has it. Nothing is shown,
 * and nothing else is sent. Returns how to stop it.
 */
export function startSnipAgent({
  page,
  allowed,
  capture = captureArea,
  watch = watchAddress,
  pick = startElementPicker,
  track = trackBoxes,
}: Args): () => void {
  let studio: string | null = null
  /** The pick under way: its request and how to stop it. One at a time; a new one ends the last. */
  let picking: { id: string; stop: () => void } | null = null
  const stopPicking = () => {
    picking?.stop()
    picking = null
  }
  /** How to stop following the elements the studio pins comments on, while it follows any. */
  let stopTracking: (() => void) | null = null
  const stopFollowing = () => {
    stopTracking?.()
    stopTracking = null
  }
  const reply = (to: string, message: AgentMessage, transfer: Transferable[] = []) =>
    page.parent.postMessage(envelope(message), to, transfer)
  const tell = (message: AgentMessage) => (studio ? [studio] : [...allowed]).forEach((origin) => reply(origin, message))
  const ready = (): AgentMessage => ({
    type: 'ready',
    href: page.location.href,
    dpr: page.devicePixelRatio || 1,
    can: ['area', 'element', 'track'],
  })

  const onMessage = (event: MessageEvent) => {
    if (event.source !== page.parent || !allowed.has(event.origin)) return
    const message = readStudioMessage(event.data)
    if (!message) return
    studio = event.origin
    if (message.type === 'hello') {
      reply(event.origin, ready())
      return
    }
    if (message.type === 'track') {
      const to = event.origin
      stopFollowing()
      if (message.selectors.length)
        stopTracking = track(page, message.selectors, (boxes) => reply(to, { type: 'boxes', boxes }))
      return
    }
    if (message.type === 'reveal') {
      revealElement(page, message.selector)
      return
    }
    if (message.type === 'unpick') {
      if (picking?.id === message.id) stopPicking()
      return
    }
    if (message.type === 'pick') {
      const { id } = message
      const to = event.origin
      stopPicking()
      picking = {
        id,
        stop: pick(page, {
          onPicked: (element) => {
            picking = null
            const area = visibleArea(element.getBoundingClientRect(), page)
            const described = describeElement(element)
            if (!area) return reply(to, { type: 'failed', id, reason: 'That element is not on screen.' })
            void capture(area).then(
              (png) => reply(to, { type: 'picked', id, png, area, element: described }, [png]),
              (error: unknown) =>
                reply(to, {
                  type: 'failed',
                  id,
                  reason: (error as Error)?.message || 'The element could not be drawn.',
                }),
            )
          },
          onCancelled: () => {
            picking = null
            reply(to, { type: 'failed', id, reason: PICK_CANCELLED })
          },
        }),
      }
      return
    }
    void capture(message.area).then(
      (png) => reply(event.origin, { type: 'snipped', id: message.id, png, area: message.area }, [png]),
      (error: unknown) =>
        reply(event.origin, {
          type: 'failed',
          id: message.id,
          reason: (error as Error)?.message || 'The page could not be drawn.',
        }),
    )
  }

  page.addEventListener('message', onMessage)
  // Said once on starting: a studio whose hello came before this script loaded hears it all the same.
  tell(ready())
  const stopWatching = watch(page, (href) => tell({ type: 'navigated', href }))
  return () => {
    page.removeEventListener('message', onMessage)
    stopPicking()
    stopFollowing()
    stopWatching()
  }
}
