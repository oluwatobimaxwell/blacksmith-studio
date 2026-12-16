import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ActiveRun } from '../queries/tasks'
import { RunStateIcon } from './run-state-icon'
import { runStateCopy } from './run-status'

/** What this run is doing, in a line: its mark, and the word for it. */
export function RunStateLine({ run }: { run: ActiveRun }) {
  const copy = runStateCopy(run)
  const color = 'ink.muted'

  return (
    <Flex align="center" gap="6px" minW={0} title={copy.detail}>
      <Flex align="center" color={color} flexShrink={0}>
        <RunStateIcon run={run} />
      </Flex>
      <Text fontSize="12px" color={color} noOfLines={1}>
        {copy.label}
      </Text>
    </Flex>
  )
}
