import { Box } from '@chakra-ui/react'
import { Button, RecordRow } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { Task } from '@blacksmith/api'
import { approveLabel, FLOW_WAIT_LOOK, type WaitOnYou } from '../utils'

interface Props {
  wait: WaitOnYou
  onOpen: (task: Task) => void
  /** Approve a ticket waiting to be accepted, from the row; absent for every other wait. */
  onApprove?: (task: Task) => void
  isApproving?: boolean
}

/** One ticket waiting on the person, as a row of the page's list: the glyph of what it waits for, its title, then
 *  its code, what to do and since when on one grey line, so every row is as tall. Opens the ticket; a ticket to accept is approved from the row too. */
export function FlowWaitRow({ wait, onOpen, onApprove, isApproving = false }: Props) {
  const look = FLOW_WAIT_LOOK[wait.reason]
  return (
    <RecordRow
      isOnPage
      onClick={() => onOpen(wait.task)}
      start={
        <Box as="span" display="inline-flex" color={look.color}>
          <look.icon size={15} aria-hidden />
        </Box>
      }
      title={wait.task.title}
      subtitle={`${wait.task.code} · ${look.words} · ${formatRelativeTime(wait.since)}`}
      hasNestedControls={Boolean(onApprove)}
      end={
        onApprove && (
          <Button size="xs" variant="primary" isLoading={isApproving} onClick={() => onApprove(wait.task)}>
            {approveLabel(wait.task)}
          </Button>
        )
      }
    />
  )
}
