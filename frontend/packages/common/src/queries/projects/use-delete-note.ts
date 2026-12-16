import { useQueryClient } from '@tanstack/react-query'
import { projectsNotesDestroyMutation, useApiMutation } from '@blacksmith/api'

/**
 * Deletes a note. No archive / soft-delete — apprentices remove
 * notes they no longer care about; if a note has been addressed
 * the growth-review evidence preserves its trace separately.
 */
export function useDeleteNote() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...projectsNotesDestroyMutation(),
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
