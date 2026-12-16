/** Where a codebase is read from: the project's, on its default branch or the one named; one ticket's branch; or one
 *  chat's in the codebase studio. */
export type CodebaseSource = { projectId: string; branch?: string } | { taskId: string } | { sessionId: string }
