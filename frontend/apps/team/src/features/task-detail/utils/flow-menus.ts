import type { ActionMenuItem } from '@blacksmith/ui-kit'
import type { PipelineStepKey } from '@blacksmith/common'

type Menus = Partial<Record<PipelineStepKey, ActionMenuItem[]>>

/** On Flow the code is Build's: its menu is the pull request's once there is one, the branch's until then. */
export function flowMenus(menus: Menus): Menus {
  const build = menus.pr?.length ? menus.pr : menus.branch
  return build ? { build } : {}
}
