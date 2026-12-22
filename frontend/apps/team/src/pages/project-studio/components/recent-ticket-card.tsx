import { Link as RouterLink } from 'react-router-dom'
import type { Task } from '@blacksmith/api'
import { PictureCard } from '@blacksmith/ui-kit'
import type { NeedItem } from '@/pages/project/utils/need-item'
import { useTaskDrag } from '@/features/studio-panel'
import { TicketPicture } from './ticket-picture'

/** A ticket waiting on the reader, as a card under a chat's box: why it waits and its title on top, its code under; it
 *  opens the ticket, and dropped on the chat it is added to the message. */
export function RecentTicketCard({ need }: { need: NeedItem & { task: Task } }) {
  const drag = useTaskDrag({ id: need.task.id, code: need.code, title: need.title })
  return (
    <PictureCard
      picture={<TicketPicture need={need} />}
      title={need.title}
      label="Ticket"
      end={need.code}
      to={need.href}
      linkAs={RouterLink}
      onDragStart={drag}
    />
  )
}
