import {
  projectSessionsAppsEntriesRetrieveOptions,
  projectSessionsBranchEntriesRetrieveOptions,
  projectsCodebaseEntriesRetrieveOptions,
  tasksBranchEntriesRetrieveOptions,
  type CodebaseDirListing,
} from '@blacksmith/api'
import type { CodebaseQuery } from './codebase-query'
import type { CodebaseSource } from './codebase-source'

/** The query for one folder of whichever codebase the source names. */
export function codebaseEntriesOptions(source: CodebaseSource, path: string): CodebaseQuery<CodebaseDirListing> {
  if ('appId' in source)
    return projectSessionsAppsEntriesRetrieveOptions({
      path: { id: source.sessionId, app_id: source.appId },
      query: { path },
    })
  if ('sessionId' in source)
    return projectSessionsBranchEntriesRetrieveOptions({ path: { id: source.sessionId }, query: { path } })
  if ('taskId' in source) return tasksBranchEntriesRetrieveOptions({ path: { id: source.taskId }, query: { path } })
  return projectsCodebaseEntriesRetrieveOptions({
    path: { id: source.projectId },
    query: source.branch ? { path, branch: source.branch } : { path },
  })
}
