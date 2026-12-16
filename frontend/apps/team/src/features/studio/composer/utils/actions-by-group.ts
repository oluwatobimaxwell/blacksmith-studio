import { SKILL_GROUPS, type SkillGroup } from './skill-commands'
import type { QuickAction } from './quick-action'

/** Actions under the group each belongs to, in the order the work goes through them; groups left empty are left out. */
export function actionsByGroup(actions: readonly QuickAction[]): { group: SkillGroup; actions: QuickAction[] }[] {
  return SKILL_GROUPS.map((group) => ({ group, actions: actions.filter((action) => action.group === group) })).filter(
    (each) => each.actions.length > 0,
  )
}
