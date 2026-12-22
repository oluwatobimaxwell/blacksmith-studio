import type { ProjectDocument } from '@blacksmith/api'
import { formatRelativeTime } from './format-last-read'

/** When a doc last changed, as "updated 2 days ago", or which sprint it waits for; empty when neither is known. */
export function docWhen(doc: ProjectDocument): string {
  if (doc.is_upcoming && doc.sprint) return `For Sprint ${doc.sprint.number}`
  const updated = formatRelativeTime(doc.updated_at)
  return updated ? `updated ${updated}` : ''
}
