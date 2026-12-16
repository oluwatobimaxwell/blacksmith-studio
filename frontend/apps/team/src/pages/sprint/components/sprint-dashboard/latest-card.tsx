import { History } from 'lucide-react'
import { useLatestSprintActivity } from '@blacksmith/common/sprint-activity'
import { Flex, Skeleton } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { DashboardCard } from '@/shared/components/dashboard-card'
import { LatestLine } from './latest-line'

const SHOWN = 6

/** What the team has been doing lately, a burst of the same action folded into one line. */
export function LatestCard({ sprintId }: { sprintId: string }) {
  const { projectId } = useCurrentProject()
  const { groups, isLoading } = useLatestSprintActivity({ projectId, sprintId, shown: SHOWN })
  return (
    <DashboardCard
      title="Latest"
      icon={<History size={13} strokeWidth={1.75} />}
      empty={!isLoading && groups.length === 0 ? 'Nothing has happened on this sprint yet.' : undefined}
    >
      <Flex direction="column" gap="sm">
        {isLoading && groups.length === 0
          ? [0, 1, 2].map((i) => <Skeleton key={i} height="15px" maxW="360px" borderRadius="xs" />)
          : groups.map((group) => <LatestLine key={group.latest.id} group={group} />)}
      </Flex>
    </DashboardCard>
  )
}
