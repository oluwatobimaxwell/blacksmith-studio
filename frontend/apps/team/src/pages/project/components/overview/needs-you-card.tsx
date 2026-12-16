import { Inbox } from 'lucide-react'
import { Badge } from '@blacksmith/ui-kit'
import { CappedList, DashboardCard } from '@/shared/components/dashboard-card'
import type { NeedItem } from '../../utils'
import { NeedList } from './need-list'

/** The most of the queue the card lists; the rest opens in a drawer. */
const SHOWN = 5

/** The reader's queue: what waits on them, worst first, each with its one move, the first marked as where to start;
 *  the first few here, and all of them in a drawer a click away. */
export function NeedsYouCard({ needs }: { needs: NeedItem[] }) {
  return (
    <DashboardCard
      title="Your queue"
      icon={<Inbox size={13} strokeWidth={1.75} />}
      action={needs.length > 0 ? <Badge intent="neutral">{needs.length}</Badge> : undefined}
      empty={needs.length === 0 ? 'You are all caught up. Nothing here waits on you.' : undefined}
    >
      <CappedList
        items={needs}
        shown={SHOWN}
        render={(items) => <NeedList needs={items} />}
        title="Your queue"
        subtitle="Everything that waits on you, worst first."
      />
    </DashboardCard>
  )
}
