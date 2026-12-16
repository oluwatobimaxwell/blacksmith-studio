import { useRef, useState, type PointerEvent } from 'react'
import { useLocalStorage } from './use-local-storage'
import { clampWithin } from './utils/clamp-within'

/** Where a dragged thing sits in what holds it: from its right edge and from its bottom edge, in pixels, so it keeps to
 *  that corner as what holds it changes size. */
export interface DragPosition {
  right: number
  bottom: number
}

/** How far a press moves before it is a drag rather than a click. */
const DRAG_THRESHOLD = 3

interface Grab {
  x: number
  y: number
  from: DragPosition
  /** How far it may go from each edge before it would leave what holds it. */
  most: DragPosition
}

/**
 * Lets an absolutely placed element (`ref`) be dragged about what holds it (its offset parent) by whatever takes the
 * `handlers`, kept wholly inside it and remembered under `storageKey`. While dragging it moves on the element itself,
 * once a frame, and is saved when let go, so it follows the pointer smoothly. A press that hardly moves stays a click:
 * `isClick` says so in the click handler, so a drag does not also click what was dragged.
 */
export function useDragPosition(storageKey: string, initial: DragPosition) {
  const [position, setPosition] = useLocalStorage<DragPosition>(storageKey, initial)
  const [isDragging, setDragging] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const grab = useRef<Grab | null>(null)
  const live = useRef<DragPosition>(position)
  const frame = useRef(0)
  const moved = useRef(false)

  const place = () => {
    frame.current = 0
    const element = ref.current
    if (!element) return
    element.style.right = `${live.current.right}px`
    element.style.bottom = `${live.current.bottom}px`
  }

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const element = ref.current
    if (event.button !== 0 || !element) return
    const holder = element.offsetParent as HTMLElement | null
    grab.current = {
      x: event.clientX,
      y: event.clientY,
      from: position,
      most: {
        right: (holder?.clientWidth ?? window.innerWidth) - element.offsetWidth,
        bottom: (holder?.clientHeight ?? window.innerHeight) - element.offsetHeight,
      },
    }
    live.current = position
    moved.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const held = grab.current
    if (!held) return
    const dx = event.clientX - held.x
    const dy = event.clientY - held.y
    if (!moved.current) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      moved.current = true
      setDragging(true)
    }
    live.current = {
      right: clampWithin(held.from.right - dx, held.most.right),
      bottom: clampWithin(held.from.bottom - dy, held.most.bottom),
    }
    if (!frame.current) frame.current = requestAnimationFrame(place)
  }

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (!grab.current) return
    grab.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (!moved.current) return
    cancelAnimationFrame(frame.current)
    place()
    setDragging(false)
    setPosition(live.current)
    // The click that ends a drag comes in this same turn; any after it is a click of its own.
    setTimeout(() => {
      moved.current = false
    }, 0)
  }

  return {
    ref,
    position,
    isDragging,
    /** Whether the click that follows a press was one, not the end of a drag. */
    isClick: () => !moved.current,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  }
}
