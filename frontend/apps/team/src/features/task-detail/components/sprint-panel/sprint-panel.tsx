import { Box, VStack } from '@chakra-ui/react'
import pluralize from 'pluralize'
import { Flex, Skeleton, Text } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { MemberFilter } from '@/shared/components/member-filter'
import type { SprintPanelState } from '../../hooks/use-sprint-panel'
import { SprintPanelOverview } from './sprint-panel-overview'
import { SprintPanelTaskRow } from './sprint-panel-task-row'

interface Props {
  sprint: Sprint | undefined
  sprintId: string
  panel: SprintPanelState
  currentTaskId: string
}

/** The ticket's sprint, down the left of its page, under its header (`SprintPanelHeader`): the sprint at the top, then its tickets, everyone's or one person's, in board order, the one the
 *  page is on marked, each a press away. */
export function SprintPanel({ sprint, sprintId, panel, currentTaskId }: Props) {
  const p = useBuildPath()
  return (
    <Box as="nav" aria-label="The sprint's tickets" h="full" display="flex" flexDirection="column" minH={0}>
      {sprint ? <SprintPanelOverview sprint={sprint} /> : <Skeleton h="140px" m="lg" />}
      <Flex align="center" justify="space-between" gap="sm" px="lg" pt="md" pb="xs">
        <Text variant="eyebrow">{pluralize('ticket', panel.tasks.length, true)}</Text>
        <MemberFilter
          ariaLabel="Whose tickets"
          options={panel.member.options}
          hasUnassigned={panel.member.hasUnassigned}
          selected={panel.member.selected}
          onChange={panel.member.setSelected}
        />
      </Flex>
      {panel.member.selected !== null && panel.tasks.length === 0 && !panel.isLoading && (
        <Text fontSize="12.5px" color="ink.faint" px="lg" py="sm">
          None of this sprint's tickets match.
        </Text>
      )}
      <VStack align="stretch" spacing={0} flex={1} minH={0} overflowY="auto" pb="lg">
        {panel.tasks.map((task) => (
          <SprintPanelTaskRow
            key={task.id}
            task={task}
            href={p.build(Path.TaskDetail, { sprintId, taskId: task.id })}
            isCurrent={task.id === currentTaskId}
          />
        ))}
      </VStack>
    </Box>
  )
}
