import type { ComponentType } from 'react'
import type { Task } from '@blacksmith/api'
import type { BoardFilter, BoardView } from '../../hooks'
import { KanbanView } from './kanban-view'
import { TableView } from './table-view'

/** Shared props every view receives. Each view picks what it needs
 *  — the switcher passes the whole bundle so adding a new view is a
 *  one-line registry change, not a prop reshuffle. */
export interface SprintViewProps {
  sprintId: string
  tasks: Task[]
  currentUserId: number | null
  isReadOnly: boolean
  activeFilter: BoardFilter
  onTaskClick?: (task: Task) => void
}

/** High-level view registry. Adding a new layout (calendar, timeline,
 *  …) means: build the component → add one entry here → widen
 *  `BoardView` in `use-board-view.ts` → add the value to
 *  `BOARD_VIEWS` in `use-sprint-view.ts` and an option in `BOARD_LAYOUTS`. No changes to the
 *  board orchestrator. */
const VIEWS: Record<BoardView, ComponentType<SprintViewProps>> = {
  kanban: KanbanView,
  table: TableView,
}

interface SprintViewSwitcherProps extends SprintViewProps {
  view: BoardView
}

export function SprintView({ view, ...props }: SprintViewSwitcherProps) {
  const View = VIEWS[view]
  return <View {...props} />
}
