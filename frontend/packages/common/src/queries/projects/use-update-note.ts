import { useQueryClient } from '@tanstack/react-query'
import { projectsNotesPartialUpdateMutation, useApiMutation } from '@blacksmith/api'

/** PATCHes body / intent on an existing note. State + lifecycle
 *  fields are server-managed so they aren't surfaced here. */
export function useUpdateNote() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...projectsNotesPartialUpdateMutation(),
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
