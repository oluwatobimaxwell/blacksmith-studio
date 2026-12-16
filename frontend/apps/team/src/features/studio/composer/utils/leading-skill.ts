import type { LeadingCommand } from '@blacksmith/ui-kit'
import { skillInMessage } from './skill-command-match'

/** The skill a request starts with, as a field highlights it: its command, and what it does on hover. */
export function leadingSkill(text: string): LeadingCommand | null {
  const found = skillInMessage(text)
  return found ? { text: found.skill.command, title: found.skill.title, description: found.skill.hint } : null
}
