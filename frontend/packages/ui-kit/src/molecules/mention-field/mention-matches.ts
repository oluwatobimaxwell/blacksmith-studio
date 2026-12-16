import type { MentionItem } from './mention-types'

/** The items holding what was searched in their label or description, case aside: those with a word of the label
 *  starting with it first. Every item for an empty search. */
export function mentionMatches(items: readonly MentionItem[], search: string): MentionItem[] {
  const wanted = search.trim().toLowerCase()
  if (!wanted) return [...items]
  const holding = items.filter((item) => `${item.label} ${item.description ?? ''}`.toLowerCase().includes(wanted))
  const first = wanted.split(/[.\s_-]/)[0]!
  const wordStarts = (item: MentionItem) =>
    item.label
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((word) => word.startsWith(first))
  return [...holding.filter(wordStarts), ...holding.filter((item) => !wordStarts(item))]
}
