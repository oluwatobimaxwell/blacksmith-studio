import { useQueryClient } from '@tanstack/react-query'
import { projectsNotesReopenCreateMutation, projectsNotesResolveCreateMutation, useApiMutation } from '@blacksmith/api'

/** Flip a note to `addressed` on user action (no PR needed). The
 *  server refuses a follow-up reopen when a PR merge stamped the
 *  closure, so this hook is safe to wire behind a single button. */
export function useResolveNote() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...projectsNotesResolveCreateMutation(),
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'projectsNotesList' }],
      })
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'projectsNotesCountsRetrieve' }],
      })
    },
  })
}

/** Reopen a manually-resolved note. The server 400s when the note
 *  was closed by a PR merge — surface the error message so the FE
 *  can toast "reopen the task instead". */
export function useReopenNote() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...projectsNotesReopenCreateMutation(),
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'projectsNotesList' }],
      })
      queryClient.invalidateQueries({
        queryKey: [{ _id: 'projectsNotesCountsRetrieve' }],
      })
    },
  })
}
