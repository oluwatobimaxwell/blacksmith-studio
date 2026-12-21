import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import type { Project } from '@blacksmith/api'
import { ProjectBarNotifications } from '@blacksmith/common/project-home'
import { BAR_HEIGHT, StudioBarSlot, useStudioBar } from '@/shared/components/studio-frame'
import { SearchTrigger } from '@/shared/search'
import { ChatsBarSwitch } from '@/features/studio-panel'
import { useStudioShell } from '@/features/studio-shell'
import { ProjectNotices, useProjectNotices } from '../notices'
import { PROJECT_BAR_WIDE } from './project-bar-wide'

/** Across the project's studio, beside its rail and over its page: the project's notifications on the
 *  right, opening in the frame's panel, and as much room on the left so what is between them sits centred. The middle holds, first of what there is, the
 *  open page's title and actions, the project's notices (who is working, what needs fixing), or search, where it reads
 *  as a place to type rather than one more page. Under the notices, search folds to its icon after the first one's
 *  button. A page that gives its title and actions, such as an artifact's, has neither search nor notifications beside
 *  them: only the notices, as icons. */
export function ProjectBar({ project }: { project: Project }) {
  const isPageBar = useStudioBar()?.isFilled ?? false
  const notices = useProjectNotices(project.id)
  const { sidebar } = useStudioShell()
  const isNoticeBar = !isPageBar && notices.hasAny
  return (
    <Flex
      as="header"
      h={BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap={{ base: 'xs', md: 'md' }}
      px={{ base: 'xs', md: 'sm' }}
      bg="surface.canvas"
      sx={{ containerType: 'inline-size', containerName: 'project-bar' }}
    >
      {!isPageBar && (
        <Box display="none" w="260px" flexShrink={1} aria-hidden sx={{ [PROJECT_BAR_WIDE]: { display: 'block' } }} />
      )}
      <ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />
      <StudioBarSlot />
      {!isPageBar && (
        <Flex flex={1} justify="center" minW={0}>
          <Box w="full" maxW={isNoticeBar ? '720px' : '360px'} display="flex" justifyContent="center" minW={0}>
            {isNoticeBar ? (
              <ProjectNotices notices={notices} leadAddon={<SearchTrigger isCompact isRound />} />
            ) : (
              <SearchTrigger />
            )}
          </Box>
        </Flex>
      )}
      <Flex
        w="auto"
        flexShrink={0}
        justify="flex-end"
        align="center"
        gap="xs"
        sx={isPageBar ? undefined : { [PROJECT_BAR_WIDE]: { width: '260px' } }}
      >
        {isPageBar && notices.hasAny && <ProjectNotices notices={notices} isCompact />}
        {!isPageBar && <ProjectBarNotifications projectId={project.id} />}
      </Flex>
    </Flex>
  )
}
