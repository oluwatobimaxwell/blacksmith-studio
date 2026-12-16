import type { CreatedWorkspace } from '@blacksmith/common/workspace-setup'
import { buildPath, Path } from '@/router/paths'

/** Where a workspace someone has just made opens: its overview. The team app makes only team workspaces, which pay
 *  with credits and have no plan to choose. */
export function createdWorkspacePath(created: CreatedWorkspace): string {
  return buildPath(Path.Overview, { workspaceId: created.id })
}
