import type { UserBrief } from '@blacksmith/api'
import { useAgent } from '@/api/hooks/ai'

/** The name of who marked a test case: the person, or the agent that tested it when no one did. */
export function useMarkerName(person: UserBrief | null | undefined, agentSlug: string | undefined): string {
  const { data: agent } = useAgent(person ? undefined : agentSlug || undefined)
  return person?.name ?? agent?.name ?? 'An agent'
}
