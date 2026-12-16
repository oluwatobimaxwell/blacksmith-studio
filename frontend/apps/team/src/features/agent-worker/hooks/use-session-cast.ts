import { useMemo } from 'react'
import { useMe } from '@blacksmith/common/hooks'
import { useAgents } from '@/api/hooks/ai'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { StudioCast } from '@/features/studio/run/utils/run-clock/studio-cast'

/** Who is in a chat with no ticket: you and the agent; and the backend's agent record behind it. */
export function useSessionCast(projectId: string, teammateSlug: string) {
  const { data: me } = useMe()
  const { data: agents } = useAgents(projectId)
  const agent = agents?.find((each) => each.slug === teammateSlug) ?? null

  const cast = useMemo<StudioCast>(() => {
    return {
      owner: { name: me?.first_name || 'You', avatarUrl: me?.avatar_url || null },
      teammate: THE_AGENT,
      qa: THE_AGENT,
    }
  }, [me?.first_name, me?.avatar_url])

  return { cast, teammate: agent, currentUserId: me?.id ?? null }
}
