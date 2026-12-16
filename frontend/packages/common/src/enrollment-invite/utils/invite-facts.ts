import type { EnrollmentInvitePreview } from '@blacksmith/api'
import type { InviteVersion } from '../types'
import { orgName } from './org-name'

/** The few facts worth checking before accepting, as label and value. */
export function inviteFacts(version: InviteVersion, invite: EnrollmentInvitePreview): [string, string][] {
  const facts: [string, string][] = [['From', orgName(invite)], ...(version.facts?.(invite) ?? [])]
  if (invite.invited_email) facts.push(['Sent to', invite.invited_email])
  return facts
}
