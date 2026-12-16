import { useMemo } from 'react'
import { useSprintsList } from '../../queries'
import { lastMatching } from '../../realtime'
import { liveSprintsPage } from './utils/live-sprints'
import { isSprints } from './utils/matchers'
import { useSprintChannel } from './use-sprint-channel'

type Options = Parameters<typeof useSprintsList>[0] & { projectId: string }

/** A project's sprints in one status, kept current by the project's channel. */
export function useLiveSprintsList(options: Options) {
  const query = useSprintsList(options)
  const messages = useSprintChannel(options.projectId)
  const data = useMemo(
    () => liveSprintsPage(lastMatching(messages, isSprints)?.sprints, options.status, query.data),
    [messages, options.status, query.data],
  )
  return { ...query, data }
}
