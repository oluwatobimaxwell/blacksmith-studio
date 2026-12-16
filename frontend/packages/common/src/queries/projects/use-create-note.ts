import { useQueryClient } from '@tanstack/react-query'
import { projectsNotesCreateMutation, useApiMutation } from '@blacksmith/api'

/**
 * POSTs a new note. Body shape: `{project_id, body, intent?}`.
 * Invalidates *every* cached notes-list + counts variant (any
 * project, any filter) by partial-matching on the generated query
 * key's `_id` field — hey-api stores keys as `[{_id, baseUrl,
 * query?}]`, so a bare `{_id}` prefix matches all variants.
 */
export function useCreateNote() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...projectsNotesCreateMutation(),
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
