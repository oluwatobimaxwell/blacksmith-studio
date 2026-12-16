import { Radio } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { LiveDot, Skeleton } from '@blacksmith/ui-kit'
import { DashboardCard } from '@/shared/components/dashboard-card'
import type { LiveRailItem, SinceItem } from '../../../utils'
import { LiveRow } from './live-row'
import { LiveSince } from './live-since'

interface Props {
  items: LiveRailItem[]
  isLoading: boolean
  since: { items: SinceItem[]; seenAt: string | null; markSeen: () => void }
}

/** The project as it moves: what changed since the reader looked, then the sprint's latest moves and each
 *  environment's newest deploy, newest first, on one thread. */
export function LiveCard({ items, isLoading, since }: Props) {
  const isQuiet = !isLoading && items.length === 0
  return (
    <DashboardCard
      title="Live"
      icon={<Radio size={13} strokeWidth={1.75} />}
      action={<LiveDot intent="working" size="sm" />}
      empty={
        isQuiet && !since.items.length ? 'Quiet for now. Moves and deploys show up here as they happen.' : undefined
      }
    >
      {since.seenAt && since.items.length > 0 && (
        <LiveSince items={since.items} seenAt={since.seenAt} onMarkSeen={since.markSeen} />
      )}
      {isLoading ? (
        <Skeleton h="120px" borderRadius="md" />
      ) : (
        <VStack as="ul" align="stretch" spacing={0} listStyleType="none">
          {items.map((item, index) => (
            <LiveRow key={item.key} item={item} isLast={index === items.length - 1} />
          ))}
        </VStack>
      )}
    </DashboardCard>
  )
}
