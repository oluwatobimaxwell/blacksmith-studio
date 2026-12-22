import type { ProjectDocument } from '@blacksmith/api'
import { sentenceCase } from '../../activity-log/sentence-case'
import { formatRelativeTime } from './format-last-read'

/** When a doc last changed, as short as a card's corner takes: "Yesterday", "Dec 18". */
export function docShortWhen(doc: Pick<ProjectDocument, 'updated_at'>): string {
  return sentenceCase(formatRelativeTime(doc.updated_at))
}
