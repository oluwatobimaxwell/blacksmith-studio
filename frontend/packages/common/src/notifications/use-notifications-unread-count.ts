import { notificationsReceiptsUnreadCountRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { useReadAgainOnMine } from '../queries/use-read-again-on-mine'
import { EventType } from '../realtime'

interface UnreadCountResponse {
  count: number
}

/**
 * Unread receipt count driving the bell badge. Workspace-wide by default; pass `projectId` to scope it to one project
 * so the badge tracks the same slice the project's inbox is showing. Read again whenever the reader's notifications
 * change. The endpoint declares no response schema, so the shape is cast here.
 */
export function useNotificationsUnreadCount({ projectId }: { projectId?: string } = {}) {
  const options = notificationsReceiptsUnreadCountRetrieveOptions({
    query: projectId ? { project_id: projectId } : undefined,
  })
  const query = useApiQuery(options)
  useReadAgainOnMine(EventType.Notice, options.queryKey)
  const data = query.data as UnreadCountResponse | undefined
  return { ...query, data, count: data?.count ?? 0 }
}
