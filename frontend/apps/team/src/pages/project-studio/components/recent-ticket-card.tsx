import type { Task } from '@blacksmith/api'
import { IconTile, PictureCard } from '@blacksmith/ui-kit'
import { NEED_LOOK } from '@/pages/project'
import type { NeedItem } from '@/pages/project/utils/need-item'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'

interface Props {
  need: NeedItem & { task: Task }
  onPick: (ticket: TicketRef) => void
}

/** A ticket waiting on the reader, as a card under a chat's box: its kind's glyph on a tile in its colour on top, its
 *  title and code under. */
export function RecentTicketCard({ need, onPick }: Props) {
  const look = NEED_LOOK[need.kind]
  return (
    <PictureCard
      picture={<IconTile icon={look.icon} color={look.color} size="lg" />}
      title={need.title}
      end={need.code}
      onClick={() => onPick(ticketRefOf(need.task))}
    />
  )
}
