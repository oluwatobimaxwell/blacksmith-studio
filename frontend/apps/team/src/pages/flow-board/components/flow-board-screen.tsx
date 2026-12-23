import { HStack } from '@chakra-ui/react'
import { Button, PageWidthToggle } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { WorkHead } from '@/shared/components/work-head'
import { FlowRoomContext } from '@/features/flow'
import { BoardSkeleton } from '@/pages/sprint'
import type { FlowBoardPageModel } from '../hooks/use-flow-board-page'
import { FlowColumnsView } from './flow-columns-view'
import { WaitingOnYou } from './waiting-on-you'

/** A Flow project's work: what waits on the person, then every stage against its limit. */
export function FlowBoardScreen({ page }: { page: FlowBoardPageModel }) {
  return (
    <ShellPage
      widenKey="flow-board"
      hasOwnWidthToggle
      header={
        <WorkHead
          actions={
            <HStack spacing="xs">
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
      loadingState={<BoardSkeleton view="kanban" />}
    >
      <WaitingOnYou waits={page.waitingOnYou} onOpen={page.openTask} />
      <FlowRoomContext.Provider value={page.waitingForRoom}>
        <FlowColumnsView
          projectId={page.projectId}
          columns={page.columns}
          tasks={page.tasks}
          currentUserId={page.currentUserId}
          onTaskClick={page.openTask}
        />
      </FlowRoomContext.Provider>
    </ShellPage>
  )
}
