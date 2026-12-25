import { History } from 'lucide-react'
import { RecordList, Text } from '@blacksmith/ui-kit'
import type { FlowActionRun } from '@blacksmith/api'
import { PanelEmpty } from '@blacksmith/common'
import { ACTIVITY_PAGE_SIZE, useActivityFeed } from '../../hooks/use-activity-feed'
import { ActivityRow } from './activity-row'

interface ActivityFeedProps {
  taskId: string
  /** On Flow: what each stage ran, shown under the move that started it. */
  stageRuns: readonly FlowActionRun[]
}

/**
 * Everything that has happened to this ticket, newest first, in one flat run of entries.
 *
 * Paged by the server rather than by us: the page the reader is on is the page that gets fetched, so a ticket with
 * four hundred entries costs the same as one with four.
 */
export function ActivityFeed({ taskId, stageRuns }: ActivityFeedProps) {
  const feed = useActivityFeed(taskId, stageRuns)

  if (feed.errorMessage && feed.events.length === 0) {
    return (
      <Text as="span" fontSize="13px" color="danger">
        {feed.errorMessage}
      </Text>
    )
  }

  return (
    <RecordList
      items={feed.events}
      getItemKey={(event) => event.id}
      renderItem={(event) => <ActivityRow event={event} runs={feed.runs.get(event.id)} />}
      isLoading={feed.isLoading}
      page={feed.page}
      pageCount={feed.pageCount}
      pageSize={ACTIVITY_PAGE_SIZE}
      total={feed.total}
      onPageChange={feed.setPage}
      frameEmpty={false}
      isOnPage
      emptyState={
        <PanelEmpty
          icon={<History size={20} aria-hidden />}
          title="No activity yet"
          description="Status changes, assignments, and edits show up here as the task progresses."
        />
      }
    />
  )
}
