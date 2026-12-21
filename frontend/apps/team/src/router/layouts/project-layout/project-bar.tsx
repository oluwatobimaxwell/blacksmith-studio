import { Flex } from '@blacksmith/ui-kit'
import { ProjectBarNotifications } from '@blacksmith/common/project-home'
import { useCurrentProject } from '@/shared/hooks'
import { BAR_HEIGHT, StudioBarSlot } from '@/shared/components/studio-frame'
import { ChatsBarSwitch } from '@/features/studio-panel'
import { useStudioShell } from '@/features/studio-shell'

/** Over a project page beside the sidebar: the switch that brings the sidebar back, the open page's title and actions
 *  when it gives them, such as an artifact's, and the project's notifications on the right. */
export function ProjectBar() {
  const { sidebar } = useStudioShell()
  const { projectId } = useCurrentProject()
  return (
    <Flex
      as="header"
      h={BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap={{ base: 'xs', md: 'md' }}
      px={{ base: 'xs', md: 'md' }}
      bg="surface.canvas"
    >
      <ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />
      <StudioBarSlot />
      <Flex flex={1} justify="flex-end">
        <ProjectBarNotifications projectId={projectId} />
      </Flex>
    </Flex>
  )
}
