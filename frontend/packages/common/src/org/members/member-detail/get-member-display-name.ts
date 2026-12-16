import type { Enrollment } from '@blacksmith/api'

/** Their name when the account carries one, then the local part of
 *  the accepted email, then the invite email (which is all we have
 *  for pending rows). Used as the member's user-facing name across
 *  the row, hero, and breadcrumb copy so they stay in sync — and so
 *  opening somebody from a roster that says "Ada Lovelace" does not
 *  head the dialog "ada". */
export function getMemberDisplayName(member: Enrollment): string {
  return member.user_name?.trim() || (member.user_email ? member.user_email.split('@')[0] : '') || member.invited_email
}
