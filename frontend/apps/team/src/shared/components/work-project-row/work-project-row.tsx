import { GitPullRequest } from 'lucide-react'
import pluralize from 'pluralize'
import { Box } from '@chakra-ui/react'
import type { WorkProject } from '@blacksmith/api'
import { Flex, RecordRow, Text } from '@blacksmith/ui-kit'
import { IconCount } from '@/shared/components/icon-count'
import { TaskMeter } from '@blacksmith/common/org/overview'
import { projectWorkLine } from '@/shared/utils/project-work-line'
import { pullRequestTotal } from '@/shared/utils/pull-request-look'
import { ProjectEnvironmentDots } from './project-environment-dots'

interface Props {
  project: WorkProject
  href: string
  /** Router state for the link, such as the page an overlay opens over. */
  linkState?: unknown
  /** Said in place of the sprint, such as that the project is still being set up. */
  note?: string
  /** An archived project, drawn quieter. */
  isDimmed?: boolean
}

/** One project: its name and sprint, its tasks, its environments and its open pull requests, in a line. */
export function WorkProjectRow({ project, href, linkState, note, isDimmed }: Props) {
  const open = pullRequestTotal(project.pull_requests)

  return (
    <RecordRow
      to={href}
      state={linkState}
      isDimmed={isDimmed}
      title={project.name}
      titleLines={1}
      subtitle={
        <Text as="span" fontSize="12.5px" color={note ? 'warning' : 'ink.muted'} noOfLines={1}>
          {note ?? projectWorkLine(project.sprint)}
        </Text>
      }
      end={
        <Flex align="center" gap="xl" display={{ base: 'none', md: 'flex' }}>
          <Box w="112px">
            {project.sprint && <TaskMeter done={project.sprint.tasks_done} total={project.sprint.tasks_total} />}
          </Box>
          <Box w="96px">
            <ProjectEnvironmentDots environments={project.environments} />
          </Box>
          <IconCount icon={GitPullRequest} count={open} label={pluralize('open pull request', open, true)} />
        </Flex>
      }
    />
  )
}
