import { Flex } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { Task } from '@blacksmith/api'
import { approveLabel, FLOW_WAIT_WORDS, type WaitOnYou } from '../utils'

interface Props {
  wait: WaitOnYou
  onOpen: (task: Task) => void
  /** Approve a ticket waiting to be accepted, from the row; absent for every other wait. */
  onApprove?: (task: Task) => void
  isApproving?: boolean
}

/** One ticket waiting on the person: its code and title, what to do, and since when. Opens the ticket; a ticket to
 *  accept is approved from the row too. */
export function WaitingOnYouRow({ wait, onOpen, onApprove, isApproving = false }: Props) {
  return (
    <Flex align="center" gap="sm" px="sm" py="xs" borderRadius="md" _hover={{ bg: 'surface.hover' }}>
      <Flex
        as="button"
        type="button"
        align="center"
        columnGap="sm"
        rowGap="2px"
        wrap="wrap"
        flex="1"
        minW={0}
        textAlign="left"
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
      {onApprove && (
        <Button size="xs" variant="primary" flexShrink={0} isLoading={isApproving} onClick={() => onApprove(wait.task)}>
          {approveLabel(wait.task)}
        </Button>
      )}
    </Flex>
  )
}
