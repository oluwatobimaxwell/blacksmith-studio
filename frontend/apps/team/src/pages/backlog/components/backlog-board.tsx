import { HStack } from '@chakra-ui/react'
import { Button, PageWidthToggle } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { WorkHead } from '@/shared/components/work-head'
import { BoardControls, BoardSkeleton, SprintBoard } from '@/pages/sprint'
import type { BacklogPageModel } from '../hooks/use-backlog-page'

/** Tasks waiting for a sprint, on the board or as a list, wherever the work is open, its filters on the head's row.
 *  Anyone can pick one up and work it from here; whoever plans the sprints adds them, and moves one into a sprint from
 *  the task. */
export function BacklogBoard({ page }: { page: BacklogPageModel }) {
  return (
    <ShellPage
      widenKey="backlog"
      hasOwnWidthToggle
      header={
        <WorkHead
          description="Tasks waiting for a sprint. Pick one up and work it, or move it into a sprint."
          actions={
            <HStack spacing="xs">
              <BoardControls board={page.board} layout={page.layout} onLayoutChange={page.setLayout} />
              <PageWidthToggle />
              {page.addTask && (
                <Button variant="primary" size="sm" onClick={page.addTask}>
                  New task
                </Button>
              )}
            </HStack>
          }
        />
      }
      errorMessage={page.errorMessage}
      isLoading={page.isLoading}
      loadingState={<BoardSkeleton view={page.layout} />}
    >
      {page.backlogId && (
        <SprintBoard sprintId={page.backlogId} board={page.board} view={page.layout} onTaskClick={page.openTask} />
      )}
    </ShellPage>
  )
}
