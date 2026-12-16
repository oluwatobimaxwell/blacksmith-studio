import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { useAgentByRole } from '@/api/hooks/ai'
import { EmWelcomeMessage, JOIN_WELCOME_COPY } from '../../../projects-empty-state'
import type { MyWorkJoinData } from '../../hooks/use-my-work-view'
import { JoinableProjectCard } from './components/joinable-project-card'

interface JoinViewProps {
  data: MyWorkJoinData
}

/**
 * Surface shown when the caller has been added to project(s) but
 * hasn't finished the join ceremony on any of them AND has no other
 * workable project. Replaces the dashboard so joining is the only
 * thing on screen.
 *
 * Structure mirrors `ProjectsEmptyState`: an EM welcome, then a list
 * of joinable projects with a primary "Join project" affordance per
 * row. Clicking a row lands on `Path.ProjectJoin`.
 */
export function JoinView({ data }: JoinViewProps) {
  const managerQuery = useAgentByRole('em')

  return (
    <Box maxW="640px" mx="auto" py={{ base: 'xl', md: 'xxl' }}>
      <Flex direction="column" gap="xxl">
        <EmWelcomeMessage
          manager={managerQuery.data ?? null}
          firstName={data.firstName}
          isLoading={managerQuery.isPending}
          copy={JOIN_WELCOME_COPY}
          orgName={data.workspaceName}
        />
        <Flex direction="column" gap="md">
          {data.projects.map((project) => (
            <JoinableProjectCard key={project.id} project={project} />
          ))}
        </Flex>
      </Flex>
    </Box>
  )
}
