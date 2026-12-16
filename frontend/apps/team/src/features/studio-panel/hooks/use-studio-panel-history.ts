import { useMemo, useState } from 'react'
import { groupByDay } from '@blacksmith/common/utils'
import { useAgents } from '@/api/hooks/ai'
import type { StudioPanelState } from './use-studio-panel'
import { chatMatches } from '../utils'

/** The chats of the history, narrowed by what is typed and grouped by the day each was last active, with the teammate
 *  each one is with. */
export function useStudioPanelHistory(projectId: string, panel: StudioPanelState) {
  const [query, setQuery] = useState('')
  const { data: agents } = useAgents(projectId)
  const matches = useMemo(
    () => panel.sessions.filter((session) => chatMatches([session.title || 'New chat', session.branch], query)),
    [panel.sessions, query],
  )
  const days = useMemo(() => groupByDay(matches, (session) => session.updated_at), [matches])
  return {
    query,
    setQuery,
    /** The chats that match, latest first. */
    matches,
    days,
    /** There are chats, but none matches what was typed. */
    isUnmatched: panel.sessions.length > 0 && matches.length === 0,
    teammateOf: (slug: string) => agents?.find((each) => each.slug === slug) ?? null,
  }
}

export type StudioPanelHistoryState = ReturnType<typeof useStudioPanelHistory>
