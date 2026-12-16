import { useState } from 'react'
import {
  organizationsDisciplinesDestroyMutation,
  organizationsDisciplinesPartialUpdateMutation,
  parseApiError,
  type DisciplineSettings,
} from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useDisciplineMutation } from '@/api/hooks/disciplines'

/** Offering a built-in discipline or not, and deleting one of the workspace's own once it is confirmed, each saying in a
 *  toast when the server refuses. */
export function useDisciplineActions(workspaceId: string) {
  const toast = useToast()
  const [deleting, setDeleting] = useState<DisciplineSettings | null>(null)
  const change = useDisciplineMutation(workspaceId, organizationsDisciplinesPartialUpdateMutation())
  const remove = useDisciplineMutation(workspaceId, organizationsDisciplinesDestroyMutation())
  const failed = (title: string) => ({
    onError: (err: unknown) => toast({ intent: 'danger', title, description: parseApiError(err).message }),
  })

  return {
    setOffered: (discipline: DisciplineSettings, offered: boolean) =>
      change.mutate(
        { path: { org_id: workspaceId, key: discipline.key }, body: { is_hidden: !offered } },
        failed("Couldn't change the discipline"),
      ),
    deleting,
    askDelete: setDeleting,
    cancelDelete: () => setDeleting(null),
    confirmDelete: () => {
      if (!deleting) return
      remove.mutate(
        { path: { org_id: workspaceId, key: deleting.key } },
        { ...failed("Couldn't delete the discipline"), onSettled: () => setDeleting(null) },
      )
    },
    isDeleting: remove.isPending,
  }
}

export type DisciplineActions = ReturnType<typeof useDisciplineActions>
