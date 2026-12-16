import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsEnrollmentsBulkInviteCreateMutation,
  organizationsEnrollmentsListQueryKey,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'

export interface UseBulkInviteFormOptions {
  orgId: string
  onSuccess: () => void
}

/**
 * State + mutation for the bulk CSV invite modal. The backend takes
 * a multipart upload where the first column is the email — partial
 * successes aren't surfaced today, so we report only the count.
 * A failure toasts.
 */
export function useBulkInviteForm({ orgId, onSuccess }: UseBulkInviteFormOptions) {
  const [file, setFile] = useState<File | null>(null)
  const mutation = useApiMutation({
    ...organizationsEnrollmentsBulkInviteCreateMutation(),
    invalidateKeys: [organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } })],
  })
  const toast = useToast()

  const reset = () => setFile(null)

  const onSubmit = (event?: { preventDefault: () => void }) => {
    event?.preventDefault()
    if (!file) return
    mutation.mutate(
      { path: { org_id: orgId }, body: { file } },
      {
        onSuccess: (created) => {
          const count = Array.isArray(created) ? created.length : 0
          toast({
            intent: 'success',
            title: count === 1 ? '1 invite sent' : `${count} invites sent`,
            description: 'Anyone already in the org was skipped.',
          })
          reset()
          onSuccess()
        },
        onError: (err) => {
          const parsed = parseApiError(err)
          toast({
            intent: 'danger',
            title: "Couldn't process the CSV",
            description: parsed.message,
          })
        },
      },
    )
  }

  return {
    file,
    setFile,
    isSubmitting: mutation.isPending,
    onSubmit,
    reset,
  }
}
