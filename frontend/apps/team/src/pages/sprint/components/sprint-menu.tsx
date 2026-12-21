import { HStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { PageWidthToggle } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import type { SprintWorkspace } from '../hooks'
import { hasBrief } from '../utils'
import { SprintActionsMenu } from './sprint-actions-menu'

/** The sprint's own controls at the end of its head: the page's width, and its menu. */
export function SprintMenu({ sprint, ws }: { sprint: Sprint; ws: SprintWorkspace }) {
  const { project } = useCurrentProject()
  return (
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
  )
}
