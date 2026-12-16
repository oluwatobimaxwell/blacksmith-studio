import { SETTINGS_GROUP } from '../utils/sections'
import { useOrgGroupTabs, type OrgGroupTab } from './use-org-group-tabs'

export type OrgSettingsTab = OrgGroupTab

/**
 * The settings pages this caller can open, in rail order.
 *
 * One list, read twice: the account menu's Settings row points at the first of them, and the workspace settings
 * modal's rail is all of them. Deriving both from one place is what stops the row opening a page the rail does not
 * show.
 *
 * Never empty. Permissions carries no capability — it is the page that explains why the others are missing — so
 * somebody who can do nothing here still has somewhere to land.
 */
export function useOrgSettingsTabs(): OrgSettingsTab[] {
  return useOrgGroupTabs(SETTINGS_GROUP)
}
