import type { ActionMenuItem } from '@blacksmith/ui-kit'
import type { TaskStatusEnum } from '@blacksmith/api'
import type { PipelineStepKey } from '@blacksmith/common'
import { FLOW_BEFORE_CODE } from './flow-stage-step'

type Menus = Partial<Record<PipelineStepKey, ActionMenuItem[]>>

/** On Flow the code is Build's: its menu is the pull request's once there is one, the branch's until then, and none
 *  before the ticket reaches Build. */
export function flowMenus(menus: Menus, status: TaskStatusEnum): Menus {
  if (FLOW_BEFORE_CODE.includes(status)) return {}
  const build = menus.pr?.length ? menus.pr : menus.branch
  return build ? { build } : {}
}
