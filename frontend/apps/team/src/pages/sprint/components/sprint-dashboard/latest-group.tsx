import { useLatestSprintActivity } from '@blacksmith/common/sprint-activity'
import { Flex, Skeleton } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import { useCurrentProject } from '@/shared/hooks'
import { LatestLine } from './latest-line'

const SHOWN = 6

/** What the team has been doing lately, a burst of the same action folded into one line. */
export function LatestGroup({ sprintId }: { sprintId: string }) {
  const { projectId } = useCurrentProject()
  const { groups, isLoading } = useLatestSprintActivity({ projectId, sprintId, shown: SHOWN })
  return (
    <FoldingGroup label="Latest" isOnPage>
      {!isLoading && groups.length === 0 ? (
        <FoldingGroupEmpty>Nothing has happened on this sprint yet.</FoldingGroupEmpty>
      ) : (
        <Flex direction="column" gap="sm" pt="xs">
          {isLoading && groups.length === 0
            ? [0, 1, 2].map((i) => <Skeleton key={i} height="15px" maxW="360px" borderRadius="xs" />)
            : groups.map((group) => <LatestLine key={group.latest.id} group={group} />)}
        </Flex>
      )}
    </FoldingGroup>
  )
}
