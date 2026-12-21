import { Flex } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import type { SprintWorkspace } from '../hooks'
import { BriefModal } from './sprint-dashboard/brief-modal'
import { SetAsideDrawer } from './set-aside-drawer'
import { SprintBoard } from './sprint-board'
import { SprintDashboard } from './sprint-dashboard'
import { SprintDialogs } from './sprint-dialogs'
import { SprintNextAction } from './sprint-next-action'

/** Under a sprint's head: the one step it waits on, such as starting it, then its tasks, as a board or a list, or its
 *  dashboard, with the prompts its menu and that step open. */
export function SprintBody({ sprint, ws }: { sprint: Sprint; ws: SprintWorkspace }) {
  return (
    <>
      <Flex direction="column" gap="lg">
        <SprintNextAction
          sprint={sprint}
          onStartSprint={ws.start.open}
          isStartingSprint={ws.start.isSubmitting}
          canCompleteSprint={ws.completion.canComplete}
          onCompleteSprint={ws.completion.open}
          isCompletingSprint={ws.completion.isSubmitting}
        />
        {ws.view === 'dashboard' ? (
          <SprintDashboard sprint={sprint} />
        ) : (
          <SprintBoard
            sprintId={sprint.id}
            board={ws.board}
            view={ws.layout}
            isReadOnly={sprint.status === 'archived'}
            onTaskClick={ws.openTask}
          />
        )}
      </Flex>

      <SprintDialogs
        sprint={sprint}
        start={ws.start}
        completion={ws.completion}
        archive={ws.archive}
        remove={ws.remove}
      />
      <BriefModal
        isOpen={ws.brief.isOpen}
        onClose={ws.brief.onClose}
        goal={sprint.goal}
        brief={sprint.brief.trim()}
        emNote={sprint.em_note?.trim()}
      />
      <SetAsideDrawer isOpen={ws.setAside.isOpen} onClose={ws.setAside.onClose} sprintId={sprint.id} />
    </>
  )
}
