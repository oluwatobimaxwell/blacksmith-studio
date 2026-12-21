import { Flex } from '@blacksmith/ui-kit'
import { BAR_HEIGHT, StudioBarSlot } from '@/shared/components/studio-frame'
import { ChatsBarSwitch } from '@/features/studio-panel'
import { useStudioShell } from '@/features/studio-shell'

/** Over a project page beside the sidebar: the switch that brings the sidebar back, and the open page's title and
 *  actions when it gives them, such as an artifact's. Search, notifications and notices are in the sidebar. */
export function ProjectBar() {
  const { sidebar } = useStudioShell()
  return (
    <Flex
      as="header"
      h={BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap={{ base: 'xs', md: 'md' }}
      px={{ base: 'xs', md: 'sm' }}
      bg="surface.canvas"
    >
      <ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />
      <StudioBarSlot />
    </Flex>
  )
}
