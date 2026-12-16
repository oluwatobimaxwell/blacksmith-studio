import type { TextCounts } from './text-counts'

const number = (n: number) => n.toLocaleString()

/** The two lines atop the floating bar's "more" menu: the doc's words and characters, and the selection's share. */
export function textCountLines(counts: TextCounts): [string, string] {
  if (!counts.selectedCharacters) return [`${number(counts.words)} words`, `${number(counts.characters)} characters`]
  return [
    `${number(counts.selectedWords)} of ${number(counts.words)} words selected`,
    `${number(counts.selectedCharacters)} of ${number(counts.characters)} characters`,
  ]
}
