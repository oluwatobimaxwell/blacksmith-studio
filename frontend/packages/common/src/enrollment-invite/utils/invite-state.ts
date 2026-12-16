import type { EnrollmentInvitePreview } from '@blacksmith/api'
import type { InviteState } from '../types'

/** Where the invite stands: accepted, withdrawn, past its date, or open. */
export function inviteState(invite: EnrollmentInvitePreview, now: number = Date.now()): InviteState {
  if (invite.accepted_at) return 'accepted'
  if (invite.status && invite.status !== 'invited' && invite.status !== 'active') return 'revoked'
  if (invite.invite_expires_at && new Date(invite.invite_expires_at).getTime() < now) return 'expired'
  return 'open'
}

/** The same address, whatever its case or spacing. */
export function emailsMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase())
}
