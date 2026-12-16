import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

/** One tab's part in the dragging: where it is held, how far it has moved, and lifted over the rest while dragged.
 *  The step picked in the chat stays put. */
export function useTabDrag(key: string, isFixed: boolean) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: key,
    disabled: isFixed,
  })
  return {
    ref: setNodeRef,
    handle: { ...attributes, ...listeners },
    style: {
      transform: CSS.Translate.toString(transform && { ...transform, y: 0 }),
      transition,
      zIndex: isDragging ? 1 : undefined,
      cursor: isFixed ? undefined : isDragging ? 'grabbing' : 'default',
    },
    isDragging,
  }
}
