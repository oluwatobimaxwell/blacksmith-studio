import pluralize from 'pluralize'

/** How many of each there are, in a few words: "2 changes · 1 log", leaving out what there is none of. */
export function countSummary(counts: readonly (readonly [count: number, noun: string])[]): string {
  return counts
    .filter(([count]) => count > 0)
    .map(([count, noun]) => pluralize(noun, count, true))
    .join(' · ')
}
