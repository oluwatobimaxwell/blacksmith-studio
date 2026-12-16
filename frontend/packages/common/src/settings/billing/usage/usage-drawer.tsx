import pluralize from 'pluralize'
import { DrawerPanel } from '@blacksmith/ui-kit'
import { useUsageEventsFeed } from '@blacksmith/common/queries/billing'
import { UsageHistoryList } from './components/usage-history-list'
import { UsageLoadError } from './components/usage-load-error'

interface UsageDrawerProps {
  isOpen: boolean
  onClose: () => void
  orgId: string | undefined
}

/** Each AI call of the past year, newest first, fetched once the
 *  drawer opens and extended as it is read. */
export function UsageDrawer({ isOpen, onClose, orgId }: UsageDrawerProps) {
  const feed = useUsageEventsFeed(orgId, { enabled: isOpen })

  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Usage history"
      subtitle={
        feed.count === 0
          ? undefined
          : `Every AI call, what it cost, and what it was for. ${pluralize('call', feed.count, true)} in the past year.`
      }
    >
      {feed.isError ? (
        <UsageLoadError />
      ) : (
        <UsageHistoryList
          events={feed.events}
          isLoading={feed.isLoading}
          hasMore={feed.hasMore}
          isLoadingMore={feed.isLoadingMore}
          onLoadMore={feed.loadMore}
        />
      )}
    </DrawerPanel>
  )
}
