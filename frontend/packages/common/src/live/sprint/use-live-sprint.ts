import { useMemo } from 'react'
import { useSprint } from '../../queries'
import { lastMatching } from '../../realtime'
import { isSprints } from './utils/matchers'
import { useSprintChannel } from './use-sprint-channel'

/** One sprint, kept current by the project's channel. */
export function useLiveSprint(projectId: string, sprintId: string | undefined) {
  const query = useSprint(sprintId)
  const messages = useSprintChannel(projectId)
  const data = useMemo(() => {
    const sent = lastMatching(messages, isSprints)?.sprints.find((sprint) => sprint.id === sprintId)
    return sent ?? query.data
  }, [messages, sprintId, query.data])
  return { ...query, data }
}
