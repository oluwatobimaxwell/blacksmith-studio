import pluralize from 'pluralize'

/** How many of something a search or filter found: "1 job matches", "3 jobs match". */
export function matchCount(noun: string, count: number): string {
  return `${pluralize(noun, count, true)} ${count === 1 ? 'matches' : 'match'}`
}
