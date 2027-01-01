import type { AskedItem } from '@blacksmith/common'
import { answeredLabels } from './answered-labels'

/** What a settled question was answered with, in a few words for its line: the options chosen and their own words, or
 *  that it went unanswered. */
export function answeredLine(item: AskedItem, answer: string, isSkipped: boolean): string {
  if (isSkipped) return 'skipped'
  const { chosen, own } = answeredLabels(item, answer)
  return [...chosen, own].filter(Boolean).join(', ') || 'no answer'
}
