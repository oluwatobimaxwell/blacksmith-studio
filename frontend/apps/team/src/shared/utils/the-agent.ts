import { AgentSlugEnum } from '@blacksmith/api'

/** The one agent the team app shows, whichever of the backend's agents does the work: no persona to pick between,
 *  one name and one mark, the same everywhere. */
export const THE_AGENT = {
  name: 'Agent',
  avatarUrl: '/agent-mark.svg',
  /** The same mark with its cursor blinking, while the agent works. */
  animatedAvatarUrl: '/agent-mark-animated.svg',
} as const

const AGENT_ID_PREFIX = 'agent:'

const AGENT_SLUGS: ReadonlySet<string> = new Set(Object.values(AgentSlugEnum))

/** Whether an actor or teammate id, 'agent:<slug>', or a bare slug names one of the backend's agents. */
export function isAgentId(id: string): boolean {
  return id.startsWith(AGENT_ID_PREFIX) || AGENT_SLUGS.has(id)
}

/** A person's or agent's id in a list of who is on what, every agent's the same, so the agent takes one row. */
export function oneAgentId(id: string): string {
  return isAgentId(id) ? AGENT_ID_PREFIX : id
}
