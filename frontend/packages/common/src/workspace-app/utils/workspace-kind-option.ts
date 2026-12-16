import type { WorkspaceApp, WorkspaceKindOption } from '../types'

/** How this app shows a kind of workspace, or its first kind when it has no such one. */
export function workspaceKindOption(app: WorkspaceApp, kind: string | undefined): WorkspaceKindOption {
  return app.setupKinds.find((option) => option.kind === kind) ?? app.setupKinds[0]!
}
