import { useMemo } from 'react'
import { useSprintActivity } from '../../queries'
import { lastMatching } from '../../realtime'
import { liveFeed } from './utils/live-feed'
import { isSprintFeedOf } from './utils/matchers'
import { useSprintChannel } from './use-sprint-channel'

type Options = Parameters<typeof useSprintActivity>[0] & { projectId: string }

/** The sprint's feed, newest first, kept current by the project's channel. */
export function useLiveSprintActivity({ projectId, ...options }: Options) {
  const query = useSprintActivity(options)
  const messages = useSprintChannel(projectId)
  const data = useMemo(() => {
    const sent = options.sprintId ? lastMatching(messages, isSprintFeedOf(options.sprintId))?.sprint_feed : undefined
    return liveFeed(sent, query.data)
  }, [messages, options.sprintId, query.data])
  return { ...query, data }
}
