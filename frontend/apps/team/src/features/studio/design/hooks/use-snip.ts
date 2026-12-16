import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import {
  bestSnipSource,
  canCaptureTab,
  cropFrame,
  designFrame,
  pointOnOverlay,
  snipSelection,
  type FrameAgentLink,
} from '../utils/snip'
import { rectBetween, type SketchPoint, type SketchRect } from '../utils/sketch'

/** Where a snip stands: off; the reader choosing the area on the page; asked to confirm when the browser wanted a
 *  fresh click before sharing; the picture being taken. */
export type SnipPhase = 'idle' | 'selecting' | 'confirm' | 'capturing'

/**
 * Snipping the page in the Design page's frame. An overlay lies over the frame while the reader drags out the part
 * they mean on the live page; letting go asks the browser to share the tab, the overlay is taken away, one frame is
 * taken by the most exact source this browser has, and the part chosen goes on as if pasted. The overlay only chooses:
 * a page cannot read another site's pixels, which is why the tab is shared at all, unless the framed page runs our
 * snip agent, which draws the part itself with no prompt.
 */
export function useSnip({
  onSnipped,
  agent = null,
}: {
  onSnipped: (file: File) => void
  agent?: FrameAgentLink | null
}) {
  const toast = useToast()
  const overlay = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<SnipPhase>('idle')
  const [anchor, setAnchor] = useState<SketchPoint | null>(null)
  const [rect, setRect] = useState<SketchRect | null>(null)

  const reset = () => {
    setPhase('idle')
    setAnchor(null)
    setRect(null)
  }
  const isChoosing = phase === 'selecting' || phase === 'confirm'

  useEffect(() => {
    if (!isChoosing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') reset()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isChoosing])
  const pointIn = (event: PointerEvent) => pointOnOverlay(event, overlay.current!.getBoundingClientRect())

  const capture = async () => {
    const target = designFrame()
    const box = overlay.current?.getBoundingClientRect()
    if (!target || !box) return reset()
    const chosen = snipSelection(box, rect, target.getBoundingClientRect())
    setPhase('capturing')
    try {
      // Called before anything else is awaited: the browser only shares the tab straight after a gesture.
      const frame = await bestSnipSource(agent).capture(target, chosen)
      const file = await cropFrame(frame, chosen)
      reset()
      onSnipped(file)
    } catch (error) {
      const name = (error as Error).name
      if (name === 'InvalidStateError') {
        // Too long since the gesture: keep the area and ask for one more click.
        setPhase('confirm')
        return
      }
      reset()
      // Saying no to the browser's prompt is a choice, not a failure.
      if (name !== 'NotAllowedError') {
        toast({ intent: 'danger', title: 'Could not snip the page', description: (error as Error).message })
      }
    }
  }

  return {
    isSupported: canCaptureTab() || agent?.isReady === true,
    /** The framed page draws snips itself: no prompt to share the tab. */
    isPromptFree: agent?.isReady === true,
    phase,
    /** The overlay over the frame is up: choosing, or confirming. */
    isChoosing,
    isBusy: phase === 'capturing',
    start: () => {
      setRect(null)
      setPhase('selecting')
    },
    cancel: reset,
    confirm: () => void capture(),
    overlay,
    rect,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || phase !== 'selecting') return
      event.currentTarget.setPointerCapture(event.pointerId)
      const at = pointIn(event)
      setAnchor(at)
      setRect(rectBetween(at, at))
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (anchor) setRect(rectBetween(anchor, pointIn(event)))
    },
    onPointerUp: () => {
      if (!anchor) return
      setAnchor(null)
      void capture()
    },
  }
}

export type SnipState = ReturnType<typeof useSnip>
