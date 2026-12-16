import type { QueryChip } from './parse-query'

/**
 * The input holds one string; the reader sees words plus chips. These
 * two convert between the views — operators are lifted to the front
 * so the chip row has a stable order no matter where they were typed.
 */

/**
 * Whitespace is load-bearing here. Splitting and rejoining would
 * collapse the trailing space the reader just typed, so the next
 * character lands against the previous word and `auth in:docs`
 * becomes `authin:docs`.
 */
export function stripChips(input: string, chips: QueryChip[]): string {
  let text = input
  for (const chip of chips) {
    // The leading space goes with the operator, so removing a chip
    // from the middle of a query does not leave a double space behind.
    text = text.replace(new RegExp(`(^|\\s)${escapeRegex(chip.raw)}(?=\\s|$)`), '')
  }
  return text.replace(/^\s+/, '')
}

export function withChips(text: string, chips: QueryChip[]): string {
  if (!chips.length) return text
  return `${chips.map((chip) => chip.raw).join(' ')} ${text}`
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
