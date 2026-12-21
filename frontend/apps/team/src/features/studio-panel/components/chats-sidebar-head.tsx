import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { ProjectBrand } from '@/shared/components/project-brand'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'
import { useCurrentProject } from '@/shared/hooks'
import { ChatsSidebarSwitch } from './chats-sidebar-switch'

/** The sidebar's own head, level with the studio's bar but with no rule under it, so it reads as the top of the list:
 *  its switch where the bar had it, so opening and shutting it never moves the switch, the project, to switch to
 *  another's studio, and at the end what sits beside the project's name: the switch between chats and code. */
export function ChatsSidebarHead({ onHide, end }: { onHide: () => void; end?: ReactNode }) {
  const { project } = useCurrentProject()
  return (
    <Flex h={BAR_HEIGHT} flexShrink={0} align="center" gap="xs" px={{ base: 'xs', md: 'md' }}>
      <ChatsSidebarSwitch isOpen onToggle={onHide} />
      <Box flex={1} minW={0}>
        <ProjectBrand currentProject={project} variant="title" switchTo={Path.ProjectStudio} hideMark />
      </Box>
      {end}
    </Flex>
  )
}
