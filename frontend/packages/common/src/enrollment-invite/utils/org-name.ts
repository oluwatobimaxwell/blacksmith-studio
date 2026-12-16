import type { EnrollmentInvitePreview } from '@blacksmith/api'

/** The workspace's name, or a fair stand-in when it has none. */
export function orgName(invite: EnrollmentInvitePreview): string {
  return invite.organization_name || 'The team'
}
