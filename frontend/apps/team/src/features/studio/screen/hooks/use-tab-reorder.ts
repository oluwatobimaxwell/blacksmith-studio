import { KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useStableCallback } from '@/shared/hooks'

/** The tab strip's dragging: a tab moves once dragged a few pixels, so a click still opens it, or with the keyboard;
 *  dropped on another, it takes that one's place. */
export function useTabReorder(onMove: (moving: string, target: string) => void) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = useStableCallback(({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(String(active.id), String(over.id))
  })
  return { sensors, onDragEnd }
}
