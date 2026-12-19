import type { AppAuditEntry } from '@blacksmith/api'
import { auditLineOf, type AuditLine } from './audit-line'

export interface AuditGroup {
  first: AuditLine
  repeated: AuditLine[]
}

const MAX_GROUP_SIZE = 20
const MAX_GROUP_SPAN_MS = 10 * 60 * 1000

function canGroup(first: AppAuditEntry, next: AppAuditEntry) {
  const firstAt = new Date(first.created_at)
  const nextAt = new Date(next.created_at)
  return (
    first.action === 'api_call' &&
    next.action === 'api_call' &&
    first.outcome === 'done' &&
    next.outcome === 'done' &&
    first.target.startsWith('GET ') &&
    first.target === next.target &&
    first.user === next.user &&
    first.project === next.project &&
    first.version === next.version &&
    firstAt.toDateString() === nextAt.toDateString() &&
    firstAt.getTime() - nextAt.getTime() <= MAX_GROUP_SPAN_MS
  )
}

/** Condense neighboring successful reads without moving or omitting any events. */
export function groupAuditEntries(entries: readonly AppAuditEntry[]): AuditGroup[] {
  const groups: AuditGroup[] = []
  let first: AppAuditEntry | undefined
  let group: AuditGroup | undefined
  for (const entry of entries) {
    const line = auditLineOf(entry)
    if (first && group && group.repeated.length < MAX_GROUP_SIZE - 1 && canGroup(first, entry)) {
      group.repeated.push(line)
    } else {
      first = entry
      group = { first: line, repeated: [] }
      groups.push(group)
    }
  }
  return groups
}
