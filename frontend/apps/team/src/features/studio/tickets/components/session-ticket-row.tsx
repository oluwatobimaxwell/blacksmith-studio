import { GitPullRequest } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { TaskPreviewById } from '@blacksmith/common/task-runs'
import type { SessionTicket } from '@blacksmith/api'
import { useTaskDrag } from '@/features/studio-panel'
import { TASK_STATUS_META } from '@/shared/utils'
import { DetailRow } from '../../screen/components/details/detail-row'

interface Props {
  ticket: SessionTicket
  /** Opens it whole in the chat's Tickets tab; none where the chat has no such tab. */
  onOpen?: () => void
}

/** One ticket the chat has worked: where it stands, its code and title, and how it stands in words; opened with a
 *  click, dragged onto the composer to work again, and previewed while rested on. Its own pull request, when it went
 *  out apart from the chat's, sits under it. */
export function SessionTicketRow({ ticket, onOpen }: Props) {
  const drag = useTaskDrag({ id: ticket.task_id, code: ticket.code, title: ticket.title })
  return (
    <>
      <TaskPreviewById taskId={ticket.task_id} placement="left-start">
        <Box draggable onDragStart={drag}>
          <DetailRow
            icon={<TaskStatusIcon status={ticket.status} size={14} />}
            to={onOpen}
            meta={TASK_STATUS_META[ticket.status].label}
            label={`${ticket.code} ${ticket.title}`}
          >
            {ticket.code} {ticket.title}
          </DetailRow>
        </Box>
      </TaskPreviewById>
      {ticket.pr_url && (
        <Box pl="lg">
          <DetailRow
            icon={<GitPullRequest size={13} />}
            href={ticket.pr_url}
            isMono
            isMuted
            label={`${ticket.code}'s pull request`}
          >
            #{ticket.pr_number}
          </DetailRow>
        </Box>
      )}
    </>
  )
}
