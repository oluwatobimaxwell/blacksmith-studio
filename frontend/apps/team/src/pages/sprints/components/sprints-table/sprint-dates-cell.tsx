import type { Sprint } from '@blacksmith/api'
import { describeSprintTiming, formatSprintDates } from '@blacksmith/common/sprints-screen'
import { Flex, Text } from '@blacksmith/ui-kit'

/** When a sprint runs, and where that stands now: days left, starting soon, overdue. */
export function SprintDatesCell({ sprint }: { sprint: Sprint }) {
  const when = describeSprintTiming(sprint)
  return (
    <Flex direction="column" gap="2px">
      <Text as="span" fontSize="13px" color="ink" whiteSpace="nowrap">
        {formatSprintDates(sprint.start_date, sprint.end_date)}
      </Text>
      {when && (
        <Text as="span" fontSize="12px" color={sprint.is_overdue ? 'danger.text' : 'ink.muted'} whiteSpace="nowrap">
          {when}
        </Text>
      )}
    </Flex>
  )
}
