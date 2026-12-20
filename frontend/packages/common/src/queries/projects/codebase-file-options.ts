import {
  projectSessionsAppsFileRetrieveOptions,
  projectSessionsBranchFileRetrieveOptions,
  projectsCodebaseFileRetrieveOptions,
  tasksBranchFileRetrieveOptions,
  type CodebaseFileContent,
} from '@blacksmith/api'
import type { CodebaseQuery } from './codebase-query'
import type { CodebaseSource } from './codebase-source'

/** The query for one file of whichever codebase the source names. */
export function codebaseFileOptions(source: CodebaseSource, path: string): CodebaseQuery<CodebaseFileContent> {
  if ('appId' in source)
    return projectSessionsAppsFileRetrieveOptions({
      path: { id: source.sessionId, app_id: source.appId },
      query: { path },
    })
  if ('sessionId' in source)
    return projectSessionsBranchFileRetrieveOptions({ path: { id: source.sessionId }, query: { path } })
  if ('taskId' in source) return tasksBranchFileRetrieveOptions({ path: { id: source.taskId }, query: { path } })
  return projectsCodebaseFileRetrieveOptions({ path: { id: source.projectId }, query: { path } })
}
