import { HStack } from '@chakra-ui/react'
import { Button, PageWidthToggle } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { WorkHead } from '@/shared/components/work-head'
import { FlowRoomContext } from '@/features/flow'
import { BoardLayoutSwitch, BoardSkeleton } from '@/pages/sprint'
import type { FlowBoardPageModel } from '../hooks/use-flow-board-page'
import { FlowColumnsView } from './flow-columns-view'
import { FlowListView } from './flow-list-view'
import { WaitingOnYou } from './waiting-on-you'

/** A Flow project's work: what waits on the person, then every stage against its limit, as the board or a list. */
export function FlowBoardScreen({ page }: { page: FlowBoardPageModel }) {
  return (
    <ShellPage
      widenKey="flow-board"
      hasOwnWidthToggle
      header={
        <WorkHead
          actions={
            <HStack spacing="xs">
              <BoardLayoutSwitch value={page.layout} onChange={page.setLayout} />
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
      <WaitingOnYou waits={page.waitingOnYou} onOpen={page.openTask} />
      <FlowRoomContext.Provider value={page.waitingForRoom}>
        {page.layout === 'table' ? (
          <FlowListView columns={page.columns} onTaskClick={page.openTask} />
        ) : (
          <FlowColumnsView
            projectId={page.projectId}
            columns={page.columns}
            tasks={page.tasks}
            currentUserId={page.currentUserId}
            onTaskClick={page.openTask}
          />
        )}
      </FlowRoomContext.Provider>
    </ShellPage>
  )
}
