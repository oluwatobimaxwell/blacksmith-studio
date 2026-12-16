import { isInApp } from '../../workspace-app/utils'
import type { WorkspaceApp, WorkspaceKindOption } from '../../workspace-app/types'

/** The kinds this app sets up first, then those the other app does, each a group of its own. */
export function groupByHandoff(kinds: WorkspaceKindOption[], app: WorkspaceApp): WorkspaceKindOption[][] {
  const here = kinds.filter((option) => isInApp(app, option.kind))
  const elsewhere = kinds.filter((option) => !isInApp(app, option.kind))
  return [here, elsewhere].filter((group) => group.length > 0)
}
