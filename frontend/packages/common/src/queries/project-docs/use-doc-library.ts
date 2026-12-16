import {
  projectsDocumentsLibraryRetrieveOptions,
  projectsDocumentsLibraryRetrieveQueryKey,
  useApiQuery,
} from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { isDocumentChange } from '../artifact-comments/threads-action'
import { useReadAgainOn } from '../use-read-again-on'

export function docLibraryQueryKey(projectId: string) {
  return projectsDocumentsLibraryRetrieveQueryKey({ query: { project_id: projectId } })
}

/** Every doc the project has, in one read. Read again whenever one is saved or deleted, by a person or a teammate. */
export function useDocLibrary(projectId: string | undefined) {
  const queryKey = docLibraryQueryKey(projectId ?? '')
  useReadAgainOn(ChannelKind.Project, projectId ?? '', EventType.Document, queryKey, undefined, isDocumentChange)
  return useApiQuery({
    ...projectsDocumentsLibraryRetrieveOptions({ query: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
}
