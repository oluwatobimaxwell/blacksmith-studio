import { Flex, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { Task } from '@blacksmith/api'
import { FLOW_WAIT_WORDS, type WaitOnYou } from '../utils'

/** One ticket waiting on the person: its code and title, what to do, and since when. Opens the ticket. */
export function WaitingOnYouRow({ wait, onOpen }: { wait: WaitOnYou; onOpen: (task: Task) => void }) {
  return (
    <Flex
      as="button"
      type="button"
      align="center"
      columnGap="sm"
      rowGap="2px"
      wrap="wrap"
      minW={0}
      px="sm"
      py="xs"
      borderRadius="md"
      textAlign="left"
      _hover={{ bg: 'surface.hover' }}
      onClick={() => onOpen(wait.task)}
    >
      <Text as="span" variant="mono" fontSize="12px" color="ink.faint" flexShrink={0}>
        {wait.task.code}
      </Text>
      <Text as="span" fontSize="13px" color="ink" noOfLines={1} flex="1 1 160px" minW={0}>
        {wait.task.title}
      </Text>
      {/* Under the title once the row is too narrow for both. */}
      <Flex as="span" align="center" gap="sm" ml="auto" flexShrink={0}>
        <Text as="span" fontSize="12px" fontWeight={500} color="accent">
          {FLOW_WAIT_WORDS[wait.reason]}
        </Text>
        <Text as="span" fontSize="12px" color="ink.faint">
          {formatRelativeTime(wait.since)}
        </Text>
      </Flex>
    </Flex>
  )
}
