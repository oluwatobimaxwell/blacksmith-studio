import { useQueryClient } from '@tanstack/react-query'
import { chatCodeReviewEndpoints, chatDesignEndpoints, chatQaEndpoints } from '@/api/hooks/chat'
import { ChannelKind, EventType, useOnRejoin, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from './types'
import { eventTarget } from './utils/event-target'

/**
 * The two things the project's channel cannot carry itself, so the tickets
 * on screen are read again instead:
 *
 * - what was sent while the connection was down, which never arrived: every
 *   ticket query on screen is read again once the channel is rejoined;
 * - a QA checklist, which is only announced as changed: it and any of its
 *   cases open in a panel are read again, with what this viewer may do;
 * - a design review, likewise: its verdicts and notes, when the reviewer or
 *   the teammate moves a note on.
 */
export function useTaskResync(projectId: string) {
  const queryClient = useQueryClient()

  useWebsocket<TaskLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, {
    limit: 1,
    where: { action: 'qa' },
    onMessage: ({ data }) => {
      if (data.action !== 'qa') return
      const qa = chatQaEndpoints(eventTarget(projectId, data))
      void queryClient.invalidateQueries({ queryKey: qa.checklistKey })
      void queryClient.invalidateQueries({ queryKey: qa.caseKeyPrefix })
    },
  })

  useWebsocket<TaskLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, {
    limit: 1,
    where: { action: 'design_review' },
    onMessage: ({ data }) => {
      if (data.action !== 'design_review') return
      void queryClient.invalidateQueries({ queryKey: chatDesignEndpoints(eventTarget(projectId, data)).reviewKey })
    },
  })

  useWebsocket<TaskLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, {
    limit: 1,
    where: { action: 'code_review' },
    onMessage: ({ data }) => {
      if (data.action !== 'code_review') return
      void queryClient.invalidateQueries({ queryKey: chatCodeReviewEndpoints(eventTarget(projectId, data)).reviewKey })
    },
  })

  useOnRejoin(
    ChannelKind.Project,
    projectId,
    () => void queryClient.invalidateQueries({ predicate: ({ queryKey }) => isTaskQuery(queryKey) }),
  )
}

/** A query the project's task channel speaks for: every generated `tasks…` read. */
function isTaskQuery(queryKey: readonly unknown[]): boolean {
  const head = queryKey[0] as { _id?: string } | undefined
  return typeof head?._id === 'string' && head._id.startsWith('tasks')
}
