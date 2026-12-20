import { projectsCodebaseFileRetrieveOptions, useApiQuery, type CodebaseFileContent } from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'
import { codebaseFileOptions } from './codebase-file-options'
import type { CodebaseSource } from './codebase-source'
import { isKnownSource } from './is-known-source'
import { sourceIds } from './source-ids'

export type { CodebaseFileContent }

/**
 * One file of a codebase, whole: the project's, one ticket's branch, one chat's, or a Studio app's the chat works on.
 *
 * The server refuses rather than truncates, so anything that arrives
 * here is the file as it is. The project's is read again when its
 * checkout changes, as a push changes the default branch.
 */
export function useCodebaseFile(source: CodebaseSource | undefined, path: string | null) {
  const { projectId } = sourceIds(source)
  useReadAgainOn(
    ChannelKind.Project,
    path ? projectId : '',
    EventType.Codebase,
    projectsCodebaseFileRetrieveOptions({ path: { id: projectId }, query: { path: path ?? '' } }).queryKey,
    { action: 'snapshot' },
  )
  return useApiQuery({
    ...codebaseFileOptions(source ?? { projectId: '' }, path ?? ''),
    enabled: isKnownSource(source) && !!path,
    retry: false,
  })
}
