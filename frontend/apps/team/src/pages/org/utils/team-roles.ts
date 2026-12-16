import { ROLE_INTENT, ROLE_LABEL, type InviteRoleOption } from '@blacksmith/common'
import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { Role792Enum, RoleF07Enum } from '@blacksmith/api'

/** A team role as it is named, the manager roles' own names and Member beside them. */
export const TEAM_ROLE_LABEL: Record<Role792Enum, string> = { ...ROLE_LABEL, member: 'Member' }

/** Its badge's tone: the owner stands out, as everywhere roles are shown. */
export const TEAM_ROLE_INTENT: Record<Role792Enum, BadgeIntent> = { ...ROLE_INTENT, member: 'neutral' }

/** The roles someone may give, as the server allows: the owner any but owner, an admin billing or member, nobody
 *  else any. Undefined when `target`'s role is not theirs to change: the owner's, or an admin's to anyone but the
 *  owner. */
export function roleChoices(callerRole: string | undefined, target?: Role792Enum): InviteRoleOption[] | undefined {
  const isOwner = callerRole === 'owner'
  if (!isOwner && callerRole !== 'admin') return undefined
  if (target === 'owner' || (target === 'admin' && !isOwner)) return undefined
  const roles: RoleF07Enum[] = isOwner ? ['member', 'billing', 'admin'] : ['member', 'billing']
  return roles.map((value) => ({ value, label: TEAM_ROLE_LABEL[value] }))
}
