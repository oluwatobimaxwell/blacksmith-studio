import { Box } from '@chakra-ui/react'
import type { MouseEvent, ReactNode } from 'react'
import { useDragPosition, type DragPosition } from '../../hooks/use-drag-position'
import { FloatingDragContext } from './floating-draggable-context'

export interface FloatingDraggableProps {
  /** Where its place is remembered, so it stays where it was left. */
  positionKey: string
  /** Where it starts, from the right and bottom edges of what holds it: its bottom right by default. */
  initial?: DragPosition
  /** What floats, with a `DragHandle` in it to move it by. */
  children: ReactNode
}

/** Floats over what holds it (its nearest positioned ancestor) and can be dragged anywhere inside it by the
 *  `DragHandle` within; the end of a drag clicks nothing. */
export function FloatingDraggable({
  positionKey,
  initial = { right: 16, bottom: 16 },
  children,
}: FloatingDraggableProps) {
  const drag = useDragPosition(positionKey, initial)
  const swallowDragClick = (event: MouseEvent) => {
    if (drag.isClick()) return
    event.preventDefault()
    event.stopPropagation()
  }
  return (
    <FloatingDragContext.Provider value={drag}>
      <Box
        ref={drag.ref}
        position="absolute"
        right={`${drag.position.right}px`}
        bottom={`${drag.position.bottom}px`}
        zIndex={5}
        // Lifted a little while held, so it reads as picked up.
        transform={drag.isDragging ? 'scale(1.03)' : undefined}
        transition="transform 0.12s ease"
        willChange={drag.isDragging ? 'right, bottom' : undefined}
        onClickCapture={swallowDragClick}
      >
        {children}
      </Box>
    </FloatingDragContext.Provider>
  )
}
