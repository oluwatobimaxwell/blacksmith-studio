import type { TaskStatusEnum } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { FLOW_EMPTY_LINES } from '../../utils'

/** What an empty stage waits for. */
export function StageEmptyLine({ stage }: { stage: TaskStatusEnum }) {
  return (
    <Text fontSize="12px" color="ink.faint" px="md" pb="md">
      {FLOW_EMPTY_LINES[stage]}
    </Text>
  )
}
