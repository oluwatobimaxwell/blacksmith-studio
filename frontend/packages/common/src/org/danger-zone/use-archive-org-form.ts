import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import {
  organizationsArchiveCreateMutation,
  organizationsListQueryKey,
  parseApiError,
  useApiMutation,
} from '@blacksmith/api'

export interface UseArchiveOrgFormOptions {
  orgId: string
  orgName: string
  /** Fires after the archive mutation resolves successfully — the
   *  caller owns post-archive navigation (each app lands somewhere
   *  different). */
  onArchived?: () => void
}

/**
 * Typed-confirm archive flow shared between the org admin app and
 * the user app's org-management modal. The Archive button is only
 * live once the operator re-types the org name.
 */
export function useArchiveOrgForm({ orgId, orgName, onArchived }: UseArchiveOrgFormOptions) {
  const [typed, setTyped] = useState('')
  const toast = useToast()
  const mutation = useApiMutation({
    ...organizationsArchiveCreateMutation(),
    invalidateKeys: [organizationsListQueryKey()],
  })

  const matches = typed.trim() === orgName

  const onArchive = () => {
    if (!matches) return
    mutation.mutate(
      { path: { org_id: orgId } },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Organisation archived',
            description: `${orgName} has been removed from your picker.`,
          })
          onArchived?.()
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't archive",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  return {
    typed,
    setTyped,
    matches,
    isArchiving: mutation.isPending,
    onArchive,
    reset: () => setTyped(''),
  }
}
