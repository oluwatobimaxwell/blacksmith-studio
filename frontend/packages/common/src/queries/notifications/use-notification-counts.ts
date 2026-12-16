import { notificationsCountsRetrieveOptions, notificationsCountsRetrieveQueryKey, useApiQuery } from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'
import { useReadAgainOnMine } from '../use-read-again-on-mine'
import { queryKeyPrefix } from '../../utils/query-key-prefix'

/** Every project's sidebar counts in the cache. */
export function notificationCountsQueryKeyPrefix() {
  return queryKeyPrefix(notificationsCountsRetrieveQueryKey({ query: { project_id: '' } }))
}

/** Aggregate counts that drive the project sidebar badges (active sprint, upcoming meetings, unread channels, docs and
 *  DMs, pending signal reviews). Read again when the project or the reader's own channel says one moved. */
export function useNotificationCounts({ projectId }: { projectId: string | undefined }) {
  const project = projectId ?? ''
  const options = notificationsCountsRetrieveOptions({ query: { project_id: project } })
  const query = useApiQuery({ ...options, enabled: !!project })
  useReadAgainOn(ChannelKind.Project, project, EventType.Badges, options.queryKey)
  useReadAgainOnMine(EventType.Badges, options.queryKey, { project_id: project })
  // A new message in a channel or a DM: its unread dot.
  useReadAgainOnMine(EventType.Conversation, options.queryKey, { action: 'created' })
  return query
}
