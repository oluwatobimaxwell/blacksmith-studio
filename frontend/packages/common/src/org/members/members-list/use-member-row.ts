import type { Enrollment } from '@blacksmith/api'
import { useResendInvite } from './use-resend-invite'

export interface UseMemberRowOptions {
  orgId: string
  member: Enrollment
}

/**
 * Mutation wiring for one row in the members table. Keeps the row
 * component a pure JSX composer.
 *
 * Resending is all a row does now. Removing somebody is a decision
 * you make after reading them, so it lives on their own surface
 * rather than one slip of the pointer away in a list.
 */
export function useMemberRow({ orgId, member }: UseMemberRowOptions) {
  const isInvited = member.status === 'invited'
  const email = member.user_email || member.invited_email
  const displayName = member.user_email ? member.user_email.split('@')[0] : member.invited_email

  const invite = useResendInvite(orgId)

  return {
    isInvited,
    email,
    displayName,
    isBusy: invite.isPending,
    onResend: () => invite.resend(member.id),
  }
}
