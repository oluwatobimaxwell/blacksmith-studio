import { createContext, useContext } from 'react'
import type { TaskDragRef } from '../utils/task-drag'

/** Where a ticket dragged by something other than the browser, such as a board, is dropped: the studio panel, or in a
 *  studio chat's Tickets tab, the chat's composer. `hover` while the pointer is over it, `take` the ticket when it is
 *  let go there. Absent where there is neither, or the person may not start work on a ticket from it. */
export interface StudioPanelTaskTarget {
  hover: (isOver: boolean) => void
  take: (task: TaskDragRef) => void
}

export const StudioPanelTaskTargetContext = createContext<StudioPanelTaskTarget | null>(null)

export const useStudioPanelTaskTarget = () => useContext(StudioPanelTaskTargetContext)
