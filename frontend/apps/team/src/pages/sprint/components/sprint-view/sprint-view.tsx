import { Flex, PageWidthToggle } from '@blacksmith/ui-kit'
import { HStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { useCurrentProject } from '@/shared/hooks'
import { useSprintWorkspace } from '../../hooks/use-sprint-workspace'
import { boardTaskCount, hasBrief } from '../../utils'
import { BriefModal } from '../sprint-dashboard/brief-modal'
import { SetAsideDrawer } from '../set-aside-drawer'
import { SprintActionsMenu } from '../sprint-actions-menu'
import { SprintBoard } from '../sprint-board'
import { SprintDashboard } from '../sprint-dashboard'
import { SprintDialogs } from '../sprint-dialogs'
import { SprintHeader } from '../sprint-header'
import { SprintNextAction } from '../sprint-next-action'
import { SprintViewTabs } from '../sprint-view-tabs'

interface Props {
  sprint: Sprint
  onDeleted?: () => void
}

/** One sprint: its head, saying which it is, where it stands, what it is for and the step it waits on, with the
 *  switch between its tabs along its foot, then its tasks, as a board or a list, or its dashboard. The sprint page and
 *  the project home show it. */
export function SprintView({ sprint, onDeleted }: Props) {
  const { project } = useCurrentProject()
  const ws = useSprintWorkspace({ sprint, onDeleted })
  const sprintId = sprint.id

  return (
    <>
      <Flex direction="column" gap="lg">
        <SprintHeader
          sprint={sprint}
          actions={
            <HStack spacing="xs">
              <PageWidthToggle />
              <SprintActionsMenu
                onOpenPlan={ws.openPlan}
                canEditPlan={!!project?.can_manage_sprints}
                onReadBrief={hasBrief(sprint) ? ws.brief.onOpen : undefined}
                onAddTask={ws.addTask}
                canComplete={ws.completion.canComplete}
                onComplete={ws.completion.open}
                canManage={!!project?.can_manage}
                onArchive={ws.archive.open}
                canDelete={ws.remove.canDelete}
                onDelete={ws.remove.open}
                onOpenSetAside={ws.setAside.onOpen}
              />
            </HStack>
          }
          nextStep={
            <SprintNextAction
              sprint={sprint}
              onStartSprint={ws.start.open}
              isStartingSprint={ws.start.isSubmitting}
              canCompleteSprint={ws.completion.canComplete}
              onCompleteSprint={ws.completion.open}
              isCompletingSprint={ws.completion.isSubmitting}
            />
          }
          tabs={
            <SprintViewTabs active={ws.view} onChange={ws.setView} taskCount={boardTaskCount(sprint.task_counts)} />
          }
        />

        {ws.view === 'dashboard' ? (
          <SprintDashboard sprint={sprint} />
        ) : (
          <SprintBoard
            sprintId={sprintId}
            view={ws.layout}
            onViewChange={ws.setLayout}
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
      <SetAsideDrawer isOpen={ws.setAside.isOpen} onClose={ws.setAside.onClose} sprintId={sprintId} />
    </>
  )
}
