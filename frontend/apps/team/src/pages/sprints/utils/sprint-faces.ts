import type { SprintMember } from '@blacksmith/api'
import type { AvatarStackItem } from '@blacksmith/ui-kit'
import { THE_AGENT } from '@/shared/utils/the-agent'

/** A sprint's people as faces, each by their name and picture, then the agent once when any agent is on it. */
export function sprintFaces(members: readonly SprintMember[]): AvatarStackItem[] {
  const faces = members
    .filter((member) => !member.agent_slug)
    .map((member) => {
      const name = member.user_brief?.name ?? 'Teammate'
      return { key: member.id, name, src: member.user_brief?.avatar_url || undefined, tooltip: name }
    })
  const agent = members.find((member) => member.agent_slug)
  return agent
    ? [...faces, { key: agent.id, name: THE_AGENT.name, src: THE_AGENT.avatarUrl, tooltip: THE_AGENT.name }]
    : faces
}
