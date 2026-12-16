import type { Enrollment } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'

/** How to reach them, and when they joined or were invited. */
export function memberSubtitle(member: Enrollment): string {
  const isInvited = member.status === 'invited'
  const email = member.user_email || member.invited_email
  const stamp = formatRelativeTime(isInvited ? member.invited_at : member.accepted_at)
  const when = stamp ? `${isInvited ? 'Invited' : 'Joined'} ${stamp}` : ''
  return [email, when].filter(Boolean).join(' · ')
}
