import { useState, type DragEvent } from 'react'
import type { PanelDrop } from '../components/panel-drop-zone'

/** Taking one kind of drag on the panel: held over it while `carries` says it is one, and handed to `take` when it lands,
 *  which says whether it held one. */
export function usePanelDrop(
  carries: (types: readonly string[]) => boolean,
  take: (dataTransfer: DataTransfer) => boolean,
): PanelDrop {
  const [isOver, setOver] = useState(false)
  const onDragOver = (event: DragEvent) => {
    if (!carries([...event.dataTransfer.types])) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setOver(true)
  }
  const onDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
  }
  const onDrop = (event: DragEvent) => {
    setOver(false)
    if (take(event.dataTransfer)) event.preventDefault()
  }
  return { isOver, handlers: { onDragOver, onDragLeave, onDrop } }
}
