import { Text } from '@blacksmith/ui-kit'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import { CappedList } from '@/shared/components/dashboard-card'
import type { NeedItem } from '../../utils'
import { NeedList } from './need-list'

/** The most of the queue the page lists; the rest opens in a drawer. */
const SHOWN = 5

/** What waits on the reader, worst first, each with its one move, the first marked as where to start; the first few
 *  here, and all of them in a drawer a click away. */
export function WaitingOnYou({ needs }: { needs: NeedItem[] }) {
  return (
    <FoldingGroup label="Waiting on you" count={needs.length || undefined} isOnPage>
      {needs.length === 0 ? (
        <Text py="sm" fontSize="14px" color="ink.muted">
          You are all caught up. Nothing here waits on you.
        </Text>
      ) : (
        <CappedList
          items={needs}
          shown={SHOWN}
          render={(items) => <NeedList needs={items} />}
          title="Waiting on you"
          subtitle="Everything that waits on you, worst first."
        />
      )}
    </FoldingGroup>
  )
}
