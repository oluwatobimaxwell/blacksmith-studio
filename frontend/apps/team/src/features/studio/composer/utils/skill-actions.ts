import type { SkillCommand } from './skill-commands'
import type { QuickAction } from './quick-action'

/** The teammate's skills as quick actions, each putting its slash command in the composer to add to and send. */
export function skillActions(fill: (command: string) => void, commands: readonly SkillCommand[]): QuickAction[] {
  return commands.map(({ command, icon, title, hint, group }) => ({
    key: command,
    icon,
    title,
    hint,
    group,
    command,
    run: () => fill(command),
  }))
}
