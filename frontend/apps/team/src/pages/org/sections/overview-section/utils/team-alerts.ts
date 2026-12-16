import type { AlertTarget } from '@blacksmith/common/workspace-alerts'
import { Path } from '@/router/paths'

/** The org page each alert target resolves on, so a nudge in the
 *  workspace-rail popmenu always lands on the fix page.
 *  `buildPath(..., { workspaceId })`. */
export const ALERT_TARGET_PATH: Record<AlertTarget, Path> = {
  billing: Path.OrgSettingsBilling,
  budgets: Path.OrgSettingsBudgets,
  members: Path.OrgMembers,
  projects: Path.Projects,
}
