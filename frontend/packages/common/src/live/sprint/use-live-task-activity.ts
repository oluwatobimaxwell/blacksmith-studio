import { useMemo } from 'react'
import { useTaskActivity } from '../../queries'
import { lastMatching } from '../../realtime'
import { liveFeed } from './utils/live-feed'
import { isTaskFeedOf } from './utils/matchers'
import { useSprintChannel } from './use-sprint-channel'

type Options = Parameters<typeof useTaskActivity>[0] & { projectId: string }

/** A ticket's feed, newest first, kept current by the project's channel. */
export function useLiveTaskActivity({ projectId, ...options }: Options) {
  const query = useTaskActivity(options)
  const messages = useSprintChannel(projectId)
  const data = useMemo(() => {
    const sent = options.taskId ? lastMatching(messages, isTaskFeedOf(options.taskId))?.task_feed : undefined
    return liveFeed(sent ?? undefined, query.data)
  }, [messages, options.taskId, query.data])
  return { ...query, data }
}
