import { HStack } from '@chakra-ui/react'
import { Button, PageWidthToggle } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import { WorkHead } from '@/shared/components/work-head'
import { FlowRoomContext } from '@/features/flow'
import { BoardLayoutSwitch, BoardSkeleton } from '@/pages/sprint'
import type { FlowBoardPageModel } from '../hooks/use-flow-board-page'
import { FLOW_LAYOUTS } from '../utils'
import { FlowBoardLayout } from './flow-board-layout'
import { WaitingOnYou } from './waiting-on-you'

/** A Flow project's work: what waits on the person, then every stage against its limit, as the board, a list or the flow. */
export function FlowBoardScreen({ page }: { page: FlowBoardPageModel }) {
  return (
    <ShellPage
      widenKey="flow-board"
      minH={page.layoutPage.fillsPage ? 'full' : undefined}
      hasOwnWidthToggle
      header={
        <WorkHead
          actions={
            <HStack spacing="xs">
              <BoardLayoutSwitch value={page.layout} onChange={page.setLayout} options={FLOW_LAYOUTS} />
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
      loadingState={<BoardSkeleton view={page.layoutPage.skeleton} />}
    >
      <WaitingOnYou waits={page.waitingOnYou} onOpen={page.openTask} />
      <FlowRoomContext.Provider value={page.waitingForRoom}>
        <FlowBoardLayout
          layout={page.layout}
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
