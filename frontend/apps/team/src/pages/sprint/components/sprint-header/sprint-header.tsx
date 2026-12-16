import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { SPRINT_HEADER_WIDE } from '../../utils'
import { SprintIdentity } from './sprint-identity'
import { SprintStatusMeta } from './sprint-status-meta'

interface SprintHeaderProps {
  sprint: Sprint
  /** The sprint's menu, beside its status. */
  actions?: ReactNode
  /** The one step the sprint waits on, such as starting it or wrapping it up. */
  nextStep?: ReactNode
  /** The switch between its views, along the block's foot. */
  tabs?: ReactNode
}

/** The head of the sprint page, plain on the page as the backlog's is: which sprint it is and where it stands beside its
 *  timing, status and menu (where its brief is read), the step it waits on, and the switch between its tabs below. */
export function SprintHeader({ sprint, actions, nextStep, tabs }: SprintHeaderProps) {
  return (
    <Box as="section" aria-label={sprint.name} sx={{ containerType: 'inline-size', containerName: 'sprint-header' }}>
      <Flex
        direction="column"
        align="flex-start"
        justify="space-between"
        gap="xs"
        sx={{ [SPRINT_HEADER_WIDE]: { flexDirection: 'row', alignItems: 'center', gap: 'var(--chakra-space-lg)' } }}
      >
        <SprintIdentity sprint={sprint} />
        <SprintStatusMeta sprint={sprint} actions={actions} />
      </Flex>
      {nextStep && (
        <Flex mt="md" direction="column" sx={{ '&:empty': { display: 'none' } }}>
          {nextStep}
        </Flex>
      )}
      {tabs && <Flex mt="lg">{tabs}</Flex>}
    </Box>
  )
}
