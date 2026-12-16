import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsEnrollmentsDestroyMutation,
  organizationsEnrollmentsListQueryKey,
  organizationsMemberActivityListQueryKey,
  organizationsMembersWorkListQueryKey,
  parseApiError,
  useApiMutation,
  type Enrollment,
} from '@blacksmith/api'

export interface UseRemoveMemberOptions {
  orgId: string
  member: Enrollment
  /** Called once they are gone — the surface that opened this member
   *  decides where the reader lands. */
  onRemoved?: () => void
}

export interface RemoveMemberAction {
  /** Revoking an invite and removing a member are the same request
   *  and different words. */
  isInvited: boolean
  email: string
  remove: () => void
  isPending: boolean
}

/**
 * Taking somebody off the organisation.
 *
 * The same request the members list used to fire from a row menu,
 * behind whatever confirmation the surface puts in front of it.
 */
export function useRemoveMember({ orgId, member, onRemoved }: UseRemoveMemberOptions): RemoveMemberAction {
  const isInvited = member.status === 'invited'
  const email = member.user_email || member.invited_email
  const toast = useToast()

  const destroy = useApiMutation({
    ...organizationsEnrollmentsDestroyMutation(),
    invalidateKeys: [
      organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: orgId } }),
      organizationsMemberActivityListQueryKey({ path: { org_id: orgId } }),
    ],
  })

  const remove = () => {
    destroy.mutate(
      { path: { org_id: orgId, enrollment_id: member.id } },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: isInvited ? 'Invite revoked' : 'Member removed',
          })
          onRemoved?.()
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: isInvited ? "Couldn't revoke" : "Couldn't remove",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  return { isInvited, email, remove, isPending: destroy.isPending }
}
