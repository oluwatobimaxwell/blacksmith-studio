import { useEffect, useRef, useState, type RefObject } from 'react'

/** How far the pointer moves before a press on the track becomes a pan, so a click stays a click. */
const PAN_THRESHOLD = 4

/** What a press can land on and still be its own thing: cards, buttons, links and fields keep their pointer. */
const OWN_POINTER = 'button, a, input, textarea, select, [role="button"], [data-no-pan]'

/**
 * Lets a horizontal track be dragged sideways from its empty space, the way a canvas pans: press on the gaps between
 * or inside its columns, move, and it follows the pointer. Presses on cards, buttons and links are left alone, so
 * dragging a card still moves the card. Snapping is held off while the track pans, or it would tug against the hand.
 */
export function useDragToPan(ref: RefObject<HTMLElement | null>): { isPanning: boolean } {
  const [isPanning, setPanning] = useState(false)
  const press = useRef<{ x: number; left: number; pointerId: number; moved: boolean } | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === 'touch') return
      if ((event.target as Element).closest(OWN_POINTER)) return
      press.current = { x: event.clientX, left: el.scrollLeft, pointerId: event.pointerId, moved: false }
    }
    const onMove = (event: PointerEvent) => {
      const current = press.current
      if (!current || current.pointerId !== event.pointerId) return
      const dx = event.clientX - current.x
      if (!current.moved) {
        if (Math.abs(dx) < PAN_THRESHOLD) return
        current.moved = true
        el.setPointerCapture(event.pointerId)
        el.style.scrollSnapType = 'none'
        setPanning(true)
      }
      el.scrollLeft = current.left - dx
    }
    const onUp = (event: PointerEvent) => {
      const current = press.current
      if (!current || current.pointerId !== event.pointerId) return
      press.current = null
      if (!current.moved) return
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId)
      el.style.scrollSnapType = ''
      setPanning(false)
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [ref])

  return { isPanning }
}
