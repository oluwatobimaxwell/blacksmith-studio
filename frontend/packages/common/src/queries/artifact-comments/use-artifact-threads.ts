import { projectsDocumentsThreadsListOptions, projectsDocumentsThreadsListQueryKey, useApiQuery } from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'
import { THREADS_ACTION } from './threads-action'

export function artifactThreadsQueryKey(documentId: string) {
  return projectsDocumentsThreadsListQueryKey({ path: { document_id: documentId } })
}

/** An artifact's comment threads, read again whenever they change, by a person or the agent. */
export function useArtifactThreads(documentId: string, projectId: string | undefined) {
  useReadAgainOn(ChannelKind.Project, projectId ?? '', EventType.Document, artifactThreadsQueryKey(documentId), {
    document_id: documentId,
    action: THREADS_ACTION,
  })
  return useApiQuery(projectsDocumentsThreadsListOptions({ path: { document_id: documentId } }))
}
