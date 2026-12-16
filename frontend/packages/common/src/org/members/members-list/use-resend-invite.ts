import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsEnrollmentsListQueryKey,
  organizationsEnrollmentsResendCreateMutation,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'

export interface ResendInvite {
  resend: (enrollmentId: string) => void
  isPending: boolean
}

/**
 * Sending an invite again.
 *
 * Every surface that lists members has a row for an invite nobody
 * accepted, and every one of them needs the same button — so the
 * mutation, the toast and the cache key live here rather than in
 * whichever list was written first.
 */
export function useResendInvite(orgId: string): ResendInvite {
  const toast = useToast()
  const resend = useApiMutation({
    ...organizationsEnrollmentsResendCreateMutation(),
    invalidateKeys: [organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } })],
  })

  return {
    isPending: resend.isPending,
    resend: (enrollmentId: string) =>
      resend.mutate(
        { path: { org_id: orgId, enrollment_id: enrollmentId } },
        {
          onSuccess: () => {
            toast({ intent: 'success', title: 'Invite resent' })
          },
          onError: (err) => {
            toast({
              intent: 'danger',
              title: "Couldn't resend",
              description: parseApiError(err).message,
            })
          },
        },
      ),
  }
}
