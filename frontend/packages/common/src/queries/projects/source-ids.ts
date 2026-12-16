import type { CodebaseSource } from './codebase-source'

/** The project's id, the ticket's or the chat's, whichever the source names, and an empty string for the others; and
 *  the project's branch to read, empty for its default one. */
export function sourceIds(source: CodebaseSource | undefined): {
  projectId: string
  taskId: string
  sessionId: string
  branch: string
} {
  return {
    projectId: source && 'projectId' in source ? source.projectId : '',
    taskId: source && 'taskId' in source ? source.taskId : '',
    sessionId: source && 'sessionId' in source ? source.sessionId : '',
    branch: source && 'projectId' in source ? (source.branch ?? '') : '',
  }
}
