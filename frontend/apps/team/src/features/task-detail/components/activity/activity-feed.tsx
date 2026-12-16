import { useState } from 'react'
import { History } from 'lucide-react'
import { RecordList, Text } from '@blacksmith/ui-kit'
import type { TaskActivityEvent } from '@blacksmith/api'
import { useLiveTaskActivity } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { PanelEmpty } from '@blacksmith/common'
import { ActivityRow } from './activity-row'

interface ActivityFeedProps {
  taskId: string
}

/** Ten to a page across every tab on the ticket, so moving between
 *  them does not change the shape of the thing you are reading. */
const PAGE_SIZE = 10

/**
 * Everything that has happened to this ticket, newest first.
 *
 * One flat run of entries. It used to be bucketed by day with every
 * bucket shut, which meant the commonest question — what happened to
 * this ticket — took a click per day to answer and arrived in pieces.
 *
 * Paged by the server rather than by us: the page the reader is on is
 * the page that gets fetched, so a ticket with four hundred entries
 * costs the same as one with four.
 */
export function ActivityFeed({ taskId }: ActivityFeedProps) {
  const [page, setPage] = useState(1)
  const { projectId } = useCurrentProject()
  const { data, isLoading, errorMessage } = useLiveTaskActivity({
    projectId,
    taskId,
    page,
    pageSize: PAGE_SIZE,
  })

  const events = (data?.results ?? []) as TaskActivityEvent[]
  const total = data?.count ?? 0

  if (errorMessage && events.length === 0) {
    return (
      <Text as="span" fontSize="13px" color="danger">
        {errorMessage}
      </Text>
    )
  }

  return (
    <RecordList
      items={events}
      getItemKey={(event) => event.id}
      renderItem={(event) => <ActivityRow event={event} />}
      isLoading={isLoading}
      page={page}
      pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
      pageSize={PAGE_SIZE}
      total={total}
      onPageChange={setPage}
      frameEmpty={false}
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
