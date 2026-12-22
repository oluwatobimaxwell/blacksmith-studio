import type { NeedItem } from '@/pages/project/utils/need-item'

/** Why a ticket waits on the reader, in the few words a card has room for: "Blocked", "Changes requested". */
export function needCardReason(need: Pick<NeedItem, 'kind' | 'why'>): string {
  return need.kind === 'review' ? 'Ready to merge' : need.why
}
