import { Box, Flex } from '@chakra-ui/react'
import type { CheckGroup } from '../utils/pr-status-copy'

const COLOR: Record<CheckGroup['result'], string> = {
  failed: 'danger',
  running: 'ink.faint',
  passed: 'success',
  skipped: 'border',
}

/** The checks as one thin bar, each group's share in its colour. */
export function PrChecksBar({ groups }: { groups: readonly CheckGroup[] }) {
  return (
    <Flex h="4px" gap="2px" borderRadius="full" overflow="hidden" aria-hidden>
      {groups.map((group) => (
        <Box key={group.result} flex={group.checks.length} bg={COLOR[group.result]} />
      ))}
    </Flex>
  )
}
