import type { CodebaseSource } from './codebase-source'
import { sourceIds } from './source-ids'

/** The source names a codebase by its id: none is read before the id is known. */
export function isKnownSource(source: CodebaseSource | undefined): source is CodebaseSource {
  const { projectId, taskId, sessionId } = sourceIds(source)
  return Boolean(projectId || taskId || sessionId)
}
