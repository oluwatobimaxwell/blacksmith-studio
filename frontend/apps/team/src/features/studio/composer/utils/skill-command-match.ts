import { ALL_SKILL_COMMANDS, type SkillCommand } from './skill-commands'

/** A message that runs a skill: the skill, and anything written after its command. */
export function skillInMessage(body: string): { skill: SkillCommand; rest: string } | null {
  const [first = '', ...after] = body.split(/(\s+)/)
  const skill = ALL_SKILL_COMMANDS.find((each) => each.command === first)
  return skill ? { skill, rest: after.join('').trim() } : null
}
