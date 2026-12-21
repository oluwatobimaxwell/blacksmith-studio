import { memo } from 'react'
import type { Task } from '@blacksmith/api'
import { Alert, Flex } from '@blacksmith/ui-kit'
import type { BoardView, SprintBoardModel } from '../hooks'
import { BoardSkeleton } from './board-skeleton'
import { SprintView } from './sprint-views'

interface SprintBoardProps {
  sprintId: string
  /** The tasks and how they are narrowed; the head shows the filters. */
  board: SprintBoardModel
  /** Which layout to draw. Owned by the page. */
  view: BoardView
  /** An archived sprint refuses changes, so nothing on it drags. */
  isReadOnly?: boolean
  onTaskClick?: (task: Task) => void
}

/** A sprint's or the backlog's tasks, on the board or as a list, as its filters narrow them. */
export const SprintBoard = memo(function SprintBoard({
  sprintId,
  board,
  view,
  isReadOnly = false,
  onTaskClick,
}: SprintBoardProps) {
  if (board.isLoading) return <BoardSkeleton view={view} />
  return (
    <Flex direction="column" gap="lg">
      {board.errorMessage && <Alert intent="danger">{board.errorMessage}</Alert>}
      <SprintView
        view={view}
        sprintId={sprintId}
        tasks={board.tasks}
        currentUserId={board.currentUserId}
        isReadOnly={isReadOnly}
        activeFilter={board.filter}
        onTaskClick={onTaskClick}
      />
    </Flex>
  )
})
