import { Box, Flex } from '@chakra-ui/react'
import { Badge, RecordRow, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { OrgProjectSprint } from '@blacksmith/api'

const INTENT = {
  planned: 'neutral',
  active: 'success',
  // A finished sprint is a fact, not a state to act on, so it reads
  // as quietly as an archived one.
  completed: 'neutral',
  archived: 'neutral',
} as const

const LABEL = {
  planned: 'Planned',
  active: 'Running',
  completed: 'Completed',
  archived: 'Archived',
} as const

type Status = keyof typeof INTENT

/**
 * One sprint: what it was called, what state it is in, and how much
 * of its board landed.
 *
 * The bar is the fraction; the "9 / 14" beside it is the fact. A
 * sprint with nothing planned reads as an empty track rather than a
 * full one — nothing done out of nothing is not success.
 */
export function SprintRow({ sprint, onOpen }: { sprint: OrgProjectSprint; onOpen: () => void }) {
  const status = (sprint.status as Status) ?? 'planned'
  const done = sprint.tasks > 0 ? (sprint.tasks_done / sprint.tasks) * 100 : 0

  return (
    <RecordRow
      title={sprint.name}
      titleAfter={<Badge intent={INTENT[status]}>{LABEL[status]}</Badge>}
      onClick={onOpen}
      aria-label={`${sprint.name}, ${sprint.tasks_done} of ${sprint.tasks} done`}
      subtitle={
        <Flex align="center" gap="sm" wrap="wrap" minW={0}>
          <Text as="span" fontSize="11.5px" color="ink.faint" fontFamily="mono">
            Sprint {sprint.number}
          </Text>
          <Text as="span" fontSize="11.5px" color="ink.faint" aria-hidden>
            ·
          </Text>
          <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
            {when(sprint)}
          </Text>
          {sprint.goal && (
            <>
              <Text as="span" fontSize="11.5px" color="ink.faint" aria-hidden>
                ·
              </Text>
              <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
                {sprint.goal}
              </Text>
            </>
          )}
        </Flex>
      }
      end={
        <Flex align="center" gap="md" flexShrink={0} minW="132px">
          <Box flex="1" h="6px" borderRadius="sm" bg="surface.subtle" minW="60px">
            <Box
              h="6px"
              borderRadius="sm"
              bg={status === 'active' ? 'accent' : 'ink.faint'}
              w={`${Math.round(done)}%`}
            />
          </Box>
          <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.subtle" whiteSpace="nowrap">
            {sprint.tasks_done} / {sprint.tasks}
          </Text>
        </Flex>
      }
    />
  )
}

/** Running sprints are about now; the rest are about when. */
function when(sprint: OrgProjectSprint): string {
  if (sprint.status === 'active') {
    return `Ends ${formatRelativeTime(sprint.end_date) || sprint.end_date}`
  }
  if (sprint.completed_at) {
    return `Completed ${formatRelativeTime(sprint.completed_at)}`
  }
  return `${sprint.start_date} – ${sprint.end_date}`
}
