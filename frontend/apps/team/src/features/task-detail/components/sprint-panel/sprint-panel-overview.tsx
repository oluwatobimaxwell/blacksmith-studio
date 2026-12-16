import { Flex, Text } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { StageBar } from '@/shared/components/sprint-glance'
import { describeSprintProgress, statusBreakdown } from '@/shared/utils'

/** The sprint at the top of its panel, under its name: its days, its goal, and where its tickets are. */
export function SprintPanelOverview({ sprint }: { sprint: Sprint }) {
  const goal = sprint.goal?.trim()
  return (
    <Flex direction="column" gap="md" px="lg" pt="md" pb="md" borderBottom="1px solid" borderColor="border.subtle">
      <Text fontSize="12px" color="ink.faint">
        {describeSprintProgress(sprint).timing}
      </Text>
      {goal && (
        <Text fontSize="13px" color="ink.muted" noOfLines={3} title={goal}>
          {goal}
        </Text>
      )}
      <StageBar stages={statusBreakdown(sprint.task_counts)} />
    </Flex>
  )
}
