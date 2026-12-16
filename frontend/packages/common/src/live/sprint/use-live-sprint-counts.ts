import { useMemo } from 'react'
import { useSprintCounts } from '../../queries'
import { lastMatching } from '../../realtime'
import { liveSprintCounts } from './utils/live-sprints'
import { isSprints } from './utils/matchers'
import { useSprintChannel } from './use-sprint-channel'

/** The sprints menu's badges, kept current by the project's channel. */
export function useLiveSprintCounts(projectId: string) {
  const query = useSprintCounts(projectId)
  const messages = useSprintChannel(projectId)
  const data = useMemo(
    () => liveSprintCounts(lastMatching(messages, isSprints)?.sprints, query.data),
    [messages, query.data],
  )
  return { ...query, data }
}
