import type { TeamAtWorkRow } from './team-at-work'

/** How many idle names the summary says before counting the rest. */
const NAMED = 2

/** The team as the overview card shows it: the reader and everyone with something on, a row each, and the idle folded
 *  into one line that names the first few. */
export function teamGroups(rows: TeamAtWorkRow[]): { shown: TeamAtWorkRow[]; idle: TeamAtWorkRow[]; idleLine: string } {
  const idle = rows.filter((row) => row.activity === 'idle' && !row.isYou)
  const shown = rows.filter((row) => !idle.includes(row))
  const names = idle.slice(0, NAMED).map((row) => row.name)
  const rest = idle.length - names.length
  const listed = rest > 0 ? `${names.join(', ')} and ${rest} more` : names.join(' and ')
  return { shown, idle, idleLine: idle.length ? `${listed} ${idle.length === 1 ? 'is' : 'are'} free right now` : '' }
}
