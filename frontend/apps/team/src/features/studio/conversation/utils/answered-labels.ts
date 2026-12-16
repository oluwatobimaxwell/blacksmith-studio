import type { AskedItem } from '@blacksmith/common'

/** What an answer to one question chose: the option labels in it, and any words of their own left over. Several
 *  labels come joined by ", ", as Claude Code joins them. */
export function answeredLabels(item: AskedItem, answer: string): { chosen: string[]; own: string } {
  const labels = item.options.map((option) => option.label)
  if (labels.includes(answer)) return { chosen: [answer], own: '' }
  const parts = answer.split(', ')
  const chosen = parts.filter((part) => labels.includes(part))
  return { chosen, own: parts.filter((part) => !labels.includes(part)).join(', ') }
}
