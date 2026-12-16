import { useState } from 'react'
import { Activity } from 'lucide-react'
import { EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { UsageHistoryEvent } from '@blacksmith/api'
import { UsageEventDialog } from './usage-event-dialog'
import { UsageEventRow } from './usage-event-row'

interface Props {
  events: UsageHistoryEvent[]
  isLoading?: boolean
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
}

/** AI calls, newest first, extended as the reader scrolls; each row a
 *  way into what the call actually did. */
export function UsageHistoryList({ events, isLoading, hasMore, isLoadingMore, onLoadMore }: Props) {
  const [open, setOpen] = useState<UsageHistoryEvent | null>(null)

  return (
    <>
      <RecordList
        items={events}
        isLoading={isLoading}
        paging="scroll"
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        getItemKey={(event) => event.id}
        renderItem={(event) => <UsageEventRow event={event} onOpen={() => setOpen(event)} />}
        emptyState={
          <EmptyState
            icon={<Activity size={24} strokeWidth={1.5} />}
            title="No usage yet"
            description="AI calls made by your team will appear here, newest first."
          />
        }
      />
      <UsageEventDialog event={open} onClose={() => setOpen(null)} />
    </>
  )
}
