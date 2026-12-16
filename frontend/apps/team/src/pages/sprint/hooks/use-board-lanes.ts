import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useCurrentProject } from '@/shared/hooks'
import { visibleBoardLanes, type BoardLaneId } from '@/shared/utils/task-lanes'

/** The board's lanes for this project: QA and Design review where the project runs them, or while a ticket is in one. */
export function useBoardLanes(lanes: Record<BoardLaneId, Task[]>) {
  const { project } = useCurrentProject()
  const runsQa = project?.qa_enabled === true
  const runsDesign = project?.design_review_enabled === true
  return useMemo(() => visibleBoardLanes({ qa: runsQa, design_review: runsDesign }, lanes), [runsQa, runsDesign, lanes])
}
