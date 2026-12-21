import { HStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { ShellPageHead } from '@blacksmith/common/shell-page'
import type { SprintWorkspace } from '../hooks'
import { boardTaskCount, sprintPageTabs } from '../utils'
import { BoardControls } from './board-controls'
import { SprintFacts } from './sprint-facts'
import { SprintMenu } from './sprint-menu'

/** The sprint page's head: its name, then its tasks or its dashboard as tabs, with the board's filters while its tasks
 *  show and the sprint's menu on their row, and the sprint in one line under them. */
export function SprintPageHead({ sprint, ws }: { sprint: Sprint; ws: SprintWorkspace }) {
  return (
    <ShellPageHead
      title={sprint.name}
      description={<SprintFacts sprint={sprint} />}
      tabs={sprintPageTabs(boardTaskCount(sprint.task_counts))}
      tabsLabel="Sprint view"
      activeTab={ws.view}
      onTabChange={ws.setView}
      actions={
        <HStack spacing="xs">
          {ws.view === 'tasks' && <BoardControls board={ws.board} layout={ws.layout} onLayoutChange={ws.setLayout} />}
          <SprintMenu sprint={sprint} ws={ws} />
        </HStack>
      }
    />
  )
}
