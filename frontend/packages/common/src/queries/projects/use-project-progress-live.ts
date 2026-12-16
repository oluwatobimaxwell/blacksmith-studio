import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { projectsProgressRetrieveQueryKey } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'

/**
 * Keeps the project's progress, which Home and the road map read, from
 * going stale. Any ticket, sprint, meeting, review or growth event on the
 * project marks it stale, and a road map on screen refetches at once.
 *
 * Mounted with the project, not with the road map: a ticket finished on
 * its own page or a meeting held in its own room must still reach a map
 * the reader opens next, which would otherwise show what it cached.
 */
export function useProjectProgressLive(projectId: string | undefined) {
  const id = projectId ?? ''
  const queryClient = useQueryClient()
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: projectsProgressRetrieveQueryKey({ path: { id } }) }),
    [queryClient, id],
  )

  useWebsocket<unknown, never>(ChannelKind.Project, id, EventType.TaskLive, { limit: 1, onMessage: refresh })
  useWebsocket<unknown, never>(ChannelKind.Project, id, EventType.Sprint, { limit: 1, onMessage: refresh })
  useWebsocket<unknown, never>(ChannelKind.Project, id, EventType.CodeReview, { limit: 1, onMessage: refresh })
  useWebsocket<unknown, never>(ChannelKind.Project, id, EventType.Growth, { limit: 1, onMessage: refresh })
}
