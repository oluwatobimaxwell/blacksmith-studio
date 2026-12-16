import { CircleAlert, CircleCheck } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { AttentionItem } from '@/shared/utils'
import { AttentionRow } from './attention-row'
import { CardEmpty, DashboardCard } from '@/shared/components/dashboard-card'

const SHOWN = 6

/** The open tasks someone should look at today, the worst first, or, when there are none, that all is well. */
export function AttentionCard({ items, sprintId }: { items: AttentionItem[]; sprintId: string }) {
  const hidden = items.length - SHOWN
  return (
    <DashboardCard
      title="Needs attention"
      icon={<CircleAlert size={13} strokeWidth={1.75} />}
      empty={
        items.length === 0 && (
          <CardEmpty icon={<CircleCheck />} title="All clear" isGood>
            Nothing is blocked, overdue or sent back by review.
          </CardEmpty>
        )
      }
    >
      <Flex direction="column">
        {items.slice(0, SHOWN).map((item) => (
          <AttentionRow key={item.task.id} item={item} sprintId={sprintId} />
        ))}
        {hidden > 0 && (
          <Text fontSize="12px" color="ink.faint" pt="xs">
            {hidden} more on the board
          </Text>
        )}
      </Flex>
    </DashboardCard>
  )
}
