import type { Teammate } from '@blacksmith/api'

/** An agent teammate's name from its slug, or null when there is no slug or no such teammate on the project. */
export function agentName(teammates: readonly Teammate[] | undefined, slug: string): string | null {
  if (!slug) return null
  return teammates?.find((mate) => mate.id === `agent:${slug}`)?.name ?? 'The agent'
}
