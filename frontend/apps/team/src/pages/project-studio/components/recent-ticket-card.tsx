import type { Task } from '@blacksmith/api'
import { PictureCard } from '@blacksmith/ui-kit'
import type { NeedItem } from '@/pages/project/utils/need-item'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { TicketPicture } from './ticket-picture'

interface Props {
  need: NeedItem & { task: Task }
  onPick: (ticket: TicketRef) => void
}

/** A ticket waiting on the reader, as a card under a chat's box: why it waits and its title on top, its code under. */
export function RecentTicketCard({ need, onPick }: Props) {
  return (
    <PictureCard
      picture={<TicketPicture need={need} />}
      title={need.title}
      label="Ticket"
      end={need.code}
      onClick={() => onPick(ticketRefOf(need.task))}
    />
  )
}
