import {
  projectSessionsBranchFileRetrieveOptions,
  projectsCodebaseFileRetrieveOptions,
  tasksBranchFileRetrieveOptions,
  useApiQuery,
  type CodebaseFileContent,
} from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'
import type { CodebaseSource } from './codebase-source'
import { sourceIds } from './source-ids'

export type { CodebaseFileContent }

/**
 * One file of a codebase, whole: the project's, one ticket's branch, or one chat's.
 *
 * The server refuses rather than truncates, so anything that arrives
 * here is the file as it is. The project's is read again when its
 * checkout changes, as a push changes the default branch.
 */
export function useCodebaseFile(source: CodebaseSource | undefined, path: string | null) {
  const { projectId, taskId, sessionId } = sourceIds(source)
  const projectOptions = projectsCodebaseFileRetrieveOptions({ path: { id: projectId }, query: { path: path ?? '' } })
  useReadAgainOn(ChannelKind.Project, path ? projectId : '', EventType.Codebase, projectOptions.queryKey, {
    action: 'snapshot',
  })
  const project = useApiQuery({
    ...projectOptions,
    enabled: !!projectId && !!path,
    retry: false,
  })
  const branch = useApiQuery({
    ...tasksBranchFileRetrieveOptions({ path: { id: taskId }, query: { path: path ?? '' } }),
    enabled: !!taskId && !!path,
    retry: false,
  })
  const chat = useApiQuery({
    ...projectSessionsBranchFileRetrieveOptions({ path: { id: sessionId }, query: { path: path ?? '' } }),
    enabled: !!sessionId && !!path,
    retry: false,
  })
  return sessionId ? chat : taskId ? branch : project
}
