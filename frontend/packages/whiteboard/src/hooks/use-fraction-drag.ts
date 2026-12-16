import type { PointerEvent } from 'react'

/** Dragging across an area as where the pointer is within it, each from 0 to 1, told as it moves and once let go. */
export function useFractionDrag(move: (x: number, y: number) => void, release: () => void) {
  const at = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const clamp = (n: number) => Math.min(1, Math.max(0, n))
    move(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height))
  }
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      at(event)
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) at(event)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.releasePointerCapture(event.pointerId)
      release()
    },
  }
}
