import { useMemo, useState } from 'react'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { usePersonalWorkspaceId } from '@/shared/hooks'
import {
  organizationsCreateMutation,
  organizationsEnrollmentsDestroyMutation,
  organizationsEnrollmentsInviteCreateMutation,
  organizationsEnrollmentsListOptions,
  organizationsEnrollmentsListQueryKey,
  organizationsEnrollmentsResendCreateMutation,
  organizationsListOptions,
  organizationsListQueryKey,
  parseApiError,
  useApiMutation,
  useApiQuery,
  type Enrollment,
} from '@blacksmith/api'

/**
 * Everything the Organisation page needs: the caller's managed team
 * org (or none yet), its member roster, and the invite / resend /
 * revoke mutations with toast wiring.
 */
export function useOrganizationPage() {
  const toast = useToast()
  const inviteModal = useDisclosure()
  const confirmRevoke = useDisclosure()
  const [pendingRevoke, setPendingRevoke] = useState<Enrollment | null>(null)

  const orgs = useApiQuery(organizationsListOptions())
  // The team org is the caller's first non-personal organisation. There's
  // no backend `kind` flag, so we exclude the personal workspace by id
  // (the `usePersonalWorkspaceId` heuristic). Held until that id resolves
  // so a loading window never mistakes the personal org for the team one.
  const personalWorkspaceId = usePersonalWorkspaceId()
  const organization = useMemo(
    () => (personalWorkspaceId ? ((orgs.data ?? []).find((o) => o.id !== personalWorkspaceId) ?? null) : null),
    [orgs.data, personalWorkspaceId],
  )
  const orgId = organization?.id

  const members = useApiQuery({
    ...organizationsEnrollmentsListOptions({ path: { org_id: orgId ?? '' } }),
    enabled: Boolean(orgId),
  })

  const membersKey = orgId ? [organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } })] : []

  const createOrg = useApiMutation({
    ...organizationsCreateMutation(),
    invalidateKeys: [organizationsListQueryKey()],
  })
  const invite = useApiMutation({
    ...organizationsEnrollmentsInviteCreateMutation(),
    invalidateKeys: membersKey,
  })
  const resend = useApiMutation({
    ...organizationsEnrollmentsResendCreateMutation(),
    invalidateKeys: membersKey,
  })
  const revoke = useApiMutation({
    ...organizationsEnrollmentsDestroyMutation(),
    invalidateKeys: membersKey,
  })

  const onCreateOrg = (name: string, billingEmail: string) => {
    createOrg.mutate(
      { body: { name, billing_email: billingEmail } },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: 'Organisation created' })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't create organisation",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  const onInvite = (email: string) => {
    if (!orgId) return
    invite.mutate(
      { path: { org_id: orgId }, body: { email } },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: `Invite sent to ${email}` })
          inviteModal.onClose()
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't send invite",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  const onResend = (enrollment: Enrollment) => {
    if (!orgId) return
    resend.mutate(
      {
        path: { org_id: orgId, enrollment_id: enrollment.id },
      },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: 'Invite resent' })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't resend invite",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  const requestRevoke = (enrollment: Enrollment) => {
    setPendingRevoke(enrollment)
    confirmRevoke.onOpen()
  }

  const onConfirmRevoke = () => {
    if (!orgId || !pendingRevoke) return
    revoke.mutate(
      {
        path: { org_id: orgId, enrollment_id: pendingRevoke.id },
      },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: pendingRevoke.status === 'invited' ? 'Invite revoked' : 'Member removed',
          })
          confirmRevoke.onClose()
          setPendingRevoke(null)
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't remove member",
            description: parseApiError(err).message,
          })
          confirmRevoke.onClose()
        },
      },
    )
  }

  const visibleMembers = (members.data ?? []).filter((m) => m.status !== 'removed')

  return {
    isLoadingOrg: orgs.isLoading,
    organization,
    members: visibleMembers,
    isLoadingMembers: members.isLoading,
    membersError: members.errorMessage,
    inviteModal,
    onInvite,
    isInviting: invite.isPending,
    onResend,
    confirmRevoke,
    pendingRevoke,
    requestRevoke,
    onConfirmRevoke,
    isRevoking: revoke.isPending,
    onCreateOrg,
    isCreatingOrg: createOrg.isPending,
  }
}
