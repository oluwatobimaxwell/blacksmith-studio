import type { Agent } from '@blacksmith/api'
import type { AuthUser } from '@blacksmith/auth'
import type { Participant } from '@blacksmith/ui-kit'
import { MESSAGE_SENDER_IDS, agentSenderId, getInitials, humanSenderId } from '../../utils'
import type { ThreadHumanSender } from '../../hooks'

/**
 * Builds the `participants` map the kit's `<Conversation>` expects from
 * the participating agents + the signed-in user + any human teammates
 * who've posted in a shared channel. Each agent is keyed by its own
 * `agent:<slug>` id and each teammate by `human:<id>`, so both
 * multi-agent rooms and multi-human channels render every bubble
 * against the right identity.
 */
export function buildParticipants(
  agents: Agent[],
  authUser: AuthUser | null,
  /** Their own photo from their profile; the sign-in provider's is the
   *  fallback. Empty draws their initials. */
  selfAvatarUrl: string | undefined,
  humanSenders: ThreadHumanSender[] = [],
  expectedAgentSlugs: string[] = [],
): Record<string, Participant> {
  const displayName = authUser?.displayName || authUser?.email || 'You'
  const selfAvatar = selfAvatarUrl || authUser?.photoURL
  const map: Record<string, Participant> = {
    [MESSAGE_SENDER_IDS.user]: {
      id: MESSAGE_SENDER_IDS.user,
      name: displayName,
      avatarLabel: getInitials(authUser?.displayName, authUser?.email),
      ...(selfAvatar ? { avatarSrc: selfAvatar } : {}),
      tone: 'user',
    },
  }

  for (const slug of expectedAgentSlugs) {
    if (!slug) continue
    const id = agentSenderId(slug)
    map[id] = {
      id,
      name: slugAsName(slug),
      avatarLabel: slug.trim().charAt(0).toUpperCase() || '?',
      tone: 'agent',
    }
  }

  for (const agent of agents) {
    const id = agentSenderId(agent.slug)
    map[id] = {
      id,
      name: agent.name,
      role: agent.role,
      avatarLabel: agent.name.trim().charAt(0).toUpperCase(),
      ...(agent.avatar_url ? { avatarSrc: agent.avatar_url } : {}),
      tone: 'agent',
    }
  }

  for (const sender of humanSenders) {
    const id = humanSenderId(sender.id)
    map[id] = {
      id,
      name: sender.name,
      avatarLabel: (sender.initials || sender.name.trim().charAt(0) || '?').toUpperCase(),
      ...(sender.avatar_url ? { avatarSrc: sender.avatar_url } : {}),
      tone: 'user',
    }
  }

  return map
}

function slugAsName(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1)
}
