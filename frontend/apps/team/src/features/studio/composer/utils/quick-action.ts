import type { LucideIcon } from 'lucide-react'
import type { SkillGroup } from './skill-commands'

/** Something the quick actions offer: a skill sent as its slash command, or one of the studio's own actions on the
 *  pull request. */
export interface QuickAction {
  key: string
  icon: LucideIcon
  title: string
  hint: string
  group: SkillGroup
  /** The slash command it sends, for a skill. */
  command?: string
  /** Why it cannot run now, shown in place of the hint; it can run when absent. */
  disabledReason?: string
  run: () => void
}
