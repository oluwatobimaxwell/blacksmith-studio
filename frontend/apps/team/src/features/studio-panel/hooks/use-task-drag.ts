import type { DragEvent } from 'react'
import { useOpenStudioPanel } from '../components/studio-panel-open-context'
import { startTaskDrag, type TaskDragRef } from '../utils/task-drag'

/** Picks a ticket up to drop on the studio panel, or on a codebase chat's composer, and brings the panel out once the
 *  drag is under way: hiding where it came from as it starts would end the drag. */
export function useTaskDrag(task: TaskDragRef) {
  const openPanel = useOpenStudioPanel()
  return (event: DragEvent) => {
    startTaskDrag(event.dataTransfer, task)
    if (openPanel) setTimeout(openPanel)
  }
}
