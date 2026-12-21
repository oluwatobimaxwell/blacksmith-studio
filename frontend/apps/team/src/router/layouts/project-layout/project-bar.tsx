import { Flex, type FlexProps } from '@blacksmith/ui-kit'
import { ProjectBarNotifications } from '@blacksmith/common/project-home'
import { useCurrentProject } from '@/shared/hooks'
import { BAR_HEIGHT, StudioBarSlot, useStudioBar } from '@/shared/components/studio-frame'
import { ChatsBarSwitch } from '@/features/studio-panel'
import { useStudioShell } from '@/features/studio-shell'

/** From tablets up: over the page, taking the pointer only where its own buttons are. */
const FLOATING: FlexProps = {
  position: { md: 'absolute' },
  top: 0,
  insetX: 0,
  zIndex: 1,
  bg: { base: 'surface.canvas', md: 'transparent' },
  pointerEvents: { md: 'none' },
  sx: { '& button, & a': { pointerEvents: 'auto' } },
}

/** Over a project page beside the sidebar: the switch that brings the sidebar back, the open page's title and actions
 *  when it gives them, such as an artifact's, and the project's notifications on the right. With no title to show it
 *  floats over the page's top corners, so the page's own head starts at the top; on a phone it always has its row. */
export function ProjectBar() {
  const { sidebar } = useStudioShell()
  const { projectId } = useCurrentProject()
  const isFloating = !useStudioBar()?.isFilled
  return (
    <Flex
      as="header"
      h={BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap={{ base: 'xs', md: 'md' }}
      px={{ base: 'xs', md: 'sm' }}
      bg="surface.canvas"
      {...(isFloating && FLOATING)}
    >
      <ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />
      <StudioBarSlot />
      <Flex flex={1} justify="flex-end">
        <ProjectBarNotifications projectId={projectId} />
      </Flex>
    </Flex>
  )
}
