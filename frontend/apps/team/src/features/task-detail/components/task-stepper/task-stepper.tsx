import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import type { TaskNavRef } from '../../hooks'
import { TaskStepLink } from './task-step-link'

interface Props {
  sprintId: string | undefined
  navigation: {
    prev: TaskNavRef | null
    next: TaskNavRef | null
    position: number | null
    total: number
  }
}

/** Where this task sits on its sprint's board, and the way to the one before and after it, as one control: the step
 *  back, where it is, the step on. */
export function TaskStepper({ sprintId, navigation }: Props) {
  if (!sprintId || navigation.position === null || navigation.total === 0) return null
  return (
    <Flex align="center" h="32px" px="2px" borderRadius="full" borderWidth="1px" borderColor="border.subtle">
      <TaskStepLink direction="prev" target={navigation.prev} sprintId={sprintId} />
      <Tooltip label={`Task ${navigation.position} of ${navigation.total} in this sprint`} openDelay={300}>
        <Text
          as="span"
          display={{ base: 'none', md: 'inline' }}
          fontFamily="mono"
          fontSize="11.5px"
          color="ink.muted"
          whiteSpace="nowrap"
          px="xs"
        >
          {navigation.position} / {navigation.total}
        </Text>
      </Tooltip>
      <TaskStepLink direction="next" target={navigation.next} sprintId={sprintId} />
    </Flex>
  )
}
