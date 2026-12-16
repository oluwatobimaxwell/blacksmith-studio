import pluralize from 'pluralize'
import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { ServerReading } from './server-readings'
import { serverReadingTone } from './server-reading-tone'

/** How the servers stand together, as the health card's badge says it: the worst of their tones. */
export function serverHealthBadge(readings: readonly ServerReading[]): { label: string; intent: BadgeIntent } {
  const offline = readings.filter((each) => serverReadingTone(each) === 'danger').length
  const problems = readings.reduce((count, each) => count + each.problems.length, 0)
  if (offline > 0) return { label: `${pluralize('server', offline, true)} offline`, intent: 'danger' }
  if (problems > 0) return { label: pluralize('problem', problems, true), intent: 'warning' }
  return { label: readings.length ? 'All well' : 'No servers', intent: readings.length ? 'success' : 'neutral' }
}
