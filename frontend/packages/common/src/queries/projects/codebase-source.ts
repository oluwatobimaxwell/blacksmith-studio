/** Where a codebase is read from: the project's, on its default branch or the one named; one ticket's branch; one
 *  chat's in the codebase studio; or a Studio app's the chat works on, as its latest save has it. */
export type CodebaseSource =
  | { projectId: string; branch?: string }
  | { taskId: string }
  | { sessionId: string }
  | { sessionId: string; appId: string }
