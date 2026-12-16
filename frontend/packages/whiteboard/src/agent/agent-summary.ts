import pluralize from 'pluralize'
import type { AgentMark } from './agent-activity'

/** The line said when the agent is done: what it added and what it changed, by count; none when it touched nothing. */
export function agentSummary(name: string, marks: Record<string, AgentMark>): string | null {
  const all = Object.values(marks)
  const added = all.filter((mark) => mark.kind === 'added').length
  const changed = all.length - added
  if (!all.length) return null
  if (!changed) return `${name} added ${pluralize('item', added, true)}`
  if (!added) return `${name} updated ${pluralize('item', changed, true)}`
  return `${name} added ${pluralize('item', added, true)} and updated ${changed}`
}
