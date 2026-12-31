import { Box } from '@chakra-ui/react'
import { ProjectNotices, useProjectNotices } from '../../components/notices'

/** The project's notices on one line under the sidebar's head, each folded to its face or icon and opening to the
 *  rest; nothing when there are none. */
export function ProjectSidebarNotices({ projectId }: { projectId: string }) {
  const notices = useProjectNotices(projectId)
  if (!notices.hasAny) return null
  return (
    <Box px="sm" pb="xs" flexShrink={0}>
      <ProjectNotices notices={notices} />
    </Box>
  )
}
