import { createContext, type PointerEvent } from 'react'

type PointerHandler = (event: PointerEvent<HTMLElement>) => void

/** What a `DragHandle` moves its `FloatingDraggable` with; null outside one. */
export interface FloatingDrag {
  isDragging: boolean
  handlers: {
    onPointerDown: PointerHandler
    onPointerMove: PointerHandler
    onPointerUp: PointerHandler
    onPointerCancel: PointerHandler
  }
}

export const FloatingDragContext = createContext<FloatingDrag | null>(null)
