import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  CANVAS_CHASE_LIMIT,
  CANVAS_HEIGHT_MESSAGE,
  CANVAS_HEIGHT_TOLERANCE,
  CANVAS_MAX_HEIGHT,
  CANVAS_MIN_HEIGHT,
} from './constants'
import { useFrameMessage } from './use-frame-message'

export interface CanvasHeight {
  /** The height the document settled on, or `null` if it has not
   *  reported one — or has proved it does not have one. */
  height: number | null
  /** The document sizes itself against its viewport rather than its
   *  content, so there is no height to discover. The caller gives it a
   *  viewport instead. */
  isViewportDriven: boolean
}

interface HeightMessage {
  type: typeof CANVAS_HEIGHT_MESSAGE
  height: unknown
}

const IDLE: CanvasHeight = { height: null, isViewportDriven: false }
const VIEWPORT_DRIVEN: CanvasHeight = { height: null, isViewportDriven: true }

interface Negotiation {
  /** The height the document is currently laid out at. */
  applied: number | null
  /** Height waiting for the next animation frame. */
  pending: number | null
  frame: number
  /** Set once this document has lost the right to move the frame. */
  stopped: boolean
  /** How much taller than we made it the document last asked to be. */
  lastGap: number | null
  /** Consecutive rounds where that gap repeated. */
  chases: number
}

function newNegotiation(): Negotiation {
  return {
    applied: null,
    pending: null,
    frame: 0,
    stopped: false,
    lastGap: null,
    chases: 0,
  }
}

/**
 * The height a canvas reports for itself, once it has one.
 *
 * Auto-sizing a frame from the document inside it is a fixed-point
 * problem, and not every document has a fixed point. The host lays the
 * document out at the height it reported; the document measures itself
 * inside that; a document built against `min-height: 100vh` — the
 * single most common thing an agent writes for a full-page interface —
 * therefore comes back asking for exactly the shell's own padding more,
 * every round, all the way to `CANVAS_MAX_HEIGHT`. Measured before this
 * existed: 79 rounds, 308px to 4048px, each one a re-render of the
 * whole conversation. That was the freeze.
 *
 * What identifies such a document is not that it changes height often —
 * an honest canvas does that whenever the reader opens something — but
 * that it changes height *by the same amount we just moved it*. So that
 * is what is measured: `CANVAS_CHASE_LIMIT` consecutive rounds of the
 * document asking for the same gap over whatever it was given, and it
 * is taken at its word — it wants a viewport, not a measurement — and
 * given one. A canvas whose height moves for its own reasons never
 * repeats a gap and is never cut off, however busy it is.
 *
 * Deliberately a count of rounds and not of elapsed time: a verdict
 * that depended on how fast the rounds arrived would be one more thing
 * about an untrusted document decided by how loaded the machine was.
 *
 * On top of that, updates are coalesced into an animation frame, so no
 * document can drive more than one re-render per frame; changes within
 * `CANVAS_HEIGHT_TOLERANCE` are dropped; and `useFrameMessage` has
 * already established the message came from this frame and throttled
 * the frame if it was flooding.
 *
 * All of it is per-document: passing `html` restarts the negotiation,
 * so a replacement canvas is not answerable for the last one. The
 * negotiation lives in a ref rather than a closure so that it survives
 * a re-render — a caller rebuilding its `ref` every render would
 * otherwise hand every document a fresh budget every time.
 */
export function useCanvasHeight(frameRef: RefObject<HTMLIFrameElement | null>, html?: string): CanvasHeight {
  const [state, setState] = useState<CanvasHeight>(IDLE)
  const [lastHtml, setLastHtml] = useState(html)
  const negotiation = useRef<Negotiation>(newNegotiation())

  if (html !== lastHtml) {
    setLastHtml(html)
    setState(IDLE)
    if (negotiation.current.frame) {
      cancelAnimationFrame(negotiation.current.frame)
    }
    negotiation.current = newNegotiation()
  }

  function flush() {
    const session = negotiation.current
    session.frame = 0
    if (session.stopped) return
    const next = session.pending
    session.pending = null
    if (next === null) return

    const previous = session.applied
    session.applied = next

    if (previous !== null) {
      const gap = next - previous
      const chasing =
        gap > CANVAS_HEIGHT_TOLERANCE &&
        session.lastGap !== null &&
        Math.abs(gap - session.lastGap) <= CANVAS_HEIGHT_TOLERANCE
      session.chases = chasing ? session.chases + 1 : 0
      session.lastGap = gap
      if (session.chases >= CANVAS_CHASE_LIMIT) {
        session.stopped = true
        setState(VIEWPORT_DRIVEN)
        return
      }
    }

    setState({ height: next, isViewportDriven: false })
  }

  useFrameMessage<HeightMessage>(frameRef, CANVAS_HEIGHT_MESSAGE, (data) => {
    const session = negotiation.current
    if (session.stopped) return
    if (typeof data.height !== 'number' || !Number.isFinite(data.height)) {
      return
    }

    const height = Math.min(CANVAS_MAX_HEIGHT, Math.max(CANVAS_MIN_HEIGHT, data.height))
    if (session.applied !== null && Math.abs(height - session.applied) <= CANVAS_HEIGHT_TOLERANCE) {
      return
    }
    session.pending = height
    if (!session.frame) session.frame = requestAnimationFrame(flush)
  })

  useEffect(
    () => () => {
      if (negotiation.current.frame) {
        cancelAnimationFrame(negotiation.current.frame)
      }
    },
    [],
  )

  return state
}
