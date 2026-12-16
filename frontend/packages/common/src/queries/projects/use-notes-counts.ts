import {
  projectsNotesCountsRetrieveOptions,
  projectsNotesCountsRetrieveQueryKey,
  useApiQuery,
  type ProjectNoteCounts,
} from '@blacksmith/api'

export type { ProjectNoteCounts }
export { projectsNotesCountsRetrieveQueryKey }

interface UseNotesCountsArgs {
  projectId: string | undefined
}

/** Two-bucket aggregate for the notes filter segments. Disabled
 *  until `projectId` is known so the caller doesn't have to gate the
 *  call site. */
export function useNotesCounts({ projectId }: UseNotesCountsArgs) {
  return useApiQuery({
    ...projectsNotesCountsRetrieveOptions({
      query: { project_id: projectId ?? '' },
    }),
    enabled: !!projectId,
  })
}
