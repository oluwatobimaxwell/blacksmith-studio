import { GitPullRequest } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import type { SessionTicket } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TaskPreviewById } from '@blacksmith/common/task-runs'
import { Link, RecordRow, Text } from '@blacksmith/ui-kit'
import { useTaskDrag } from '@/features/studio-panel'
import { TASK_STATUS_META } from '@/shared/utils'

interface Props {
  ticket: SessionTicket
  onOpen: () => void
}

/** One ticket this chat works, as a row of the tab's page: where it stands, its title, and its code, with its own pull
 *  request when it went out apart from the chat's. Opened whole with a click, dragged onto the composer to work again,
 *  previewed while rested on. */
export function ChatTicketRow({ ticket, onOpen }: Props) {
  const drag = useTaskDrag({ id: ticket.task_id, code: ticket.code, title: ticket.title })
  const status = TASK_STATUS_META[ticket.status].label
  return (
    <TaskPreviewById taskId={ticket.task_id} placement="left-start">
      <Box>
        <RecordRow
          isOnPage
          onClick={onOpen}
          onDragStart={drag}
          start={
            <Box as="span" display="inline-flex" title={status}>
              <TaskStatusIcon status={ticket.status} size={15} />
            </Box>
          }
          title={ticket.title}
          hasNestedControls={Boolean(ticket.pr_url)}
          end={
            <HStack spacing="md">
              {ticket.pr_url && (
                <Link
                  href={ticket.pr_url}
                  isExternal
                  display="inline-flex"
                  alignItems="center"
                  gap="xs"
                  fontFamily="mono"
                  fontSize="12px"
                  color="ink.muted"
                  aria-label={`${ticket.code}'s pull request`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <GitPullRequest size={13} aria-hidden />#{ticket.pr_number}
                </Link>
              )}
              <Text as="span" fontFamily="mono" fontSize="12px" color="ink.faint">
                {ticket.code}
              </Text>
            </HStack>
          }
          aria-label={`${ticket.code} ${ticket.title}, ${status}`}
        />
      </Box>
    </TaskPreviewById>
  )
}
