import type { Sprint } from '@blacksmith/api'
import { sprintProgress } from '@blacksmith/common/utils'
import { Flex, Progress, Text } from '@blacksmith/ui-kit'

/** How much of a sprint is done: a bar, and done of in scope, or how many it holds before it starts. */
export function SprintProgressCell({ sprint }: { sprint: Sprint }) {
  const { done, inScope, pct } = sprintProgress(sprint.task_counts)
  const hasStarted = sprint.status !== 'planned'
  return (
    <Flex align="center" gap="sm" minW="140px">
      {hasStarted && (
        <Progress value={pct} size="xs" flex={1} borderRadius="full" aria-label={`${Math.round(pct)}% done`} />
      )}
      <Text
        as="span"
        fontFamily="mono"
        fontSize="12px"
        color="ink.muted"
        whiteSpace="nowrap"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {hasStarted ? `${done}/${inScope}` : `${inScope} tasks`}
      </Text>
    </Flex>
  )
}
