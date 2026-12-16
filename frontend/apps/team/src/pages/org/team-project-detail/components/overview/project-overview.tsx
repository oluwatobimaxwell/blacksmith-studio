import { Flex } from '@chakra-ui/react'
import { Alert, Skeleton } from '@blacksmith/ui-kit'
import { useProjectOverview } from '@/api/hooks/organizations'
import { BoardBlock } from './board-block'
import { SprintBlock } from './sprint-block'
import { TeamBlock } from './team-block'

interface Props {
  orgId: string
  projectId: string
  /** The window the movement figures cover. */
  days?: number
}

/**
 * The admin's first read of a project: who is on it, is the work
 * moving, is the sprint going to land.
 *
 * Every figure is the server's.
 */
export function ProjectOverview({ orgId, projectId, days }: Props) {
  const { overview, isLoading, errorMessage } = useProjectOverview(orgId, projectId, { days })

  if (errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load this project">
        {errorMessage}
      </Alert>
    )
  }

  if (isLoading || !overview) {
    return (
      <Flex direction="column" gap="lg">
        <Skeleton height="220px" borderRadius="lg" />
        <Skeleton height="180px" borderRadius="lg" />
      </Flex>
    )
  }

  return (
    <Flex direction="column" gap="lg">
      <TeamBlock team={overview.team} />
      <BoardBlock tasks={overview.tasks} />
      <SprintBlock sprints={overview.sprints} />
    </Flex>
  )
}
