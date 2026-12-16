import type { ServerCommand } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'

/** How a command stands, as its card's badge says it. */
export function serverCommandBadge(command: ServerCommand): { label: string; intent: BadgeIntent } {
  switch (command.state) {
    case 'waiting':
      return { label: 'Waiting on you', intent: 'primary' }
    case 'running':
      return { label: 'Running', intent: 'warning' }
    case 'succeeded':
      return { label: 'Done', intent: 'success' }
    case 'failed':
      return {
        label: command.exit_code === null ? 'Failed' : `Failed, exit code ${command.exit_code}`,
        intent: 'danger',
      }
    case 'declined':
      return { label: 'Declined', intent: 'neutral' }
    default:
      return { label: 'Not run', intent: 'neutral' }
  }
}
