/**
 * The next name to try when the one they asked for is taken.
 *
 * `harbour` becomes `harbour-2`, and `harbour-2` becomes `harbour-3`,
 * so somebody who hits the clash twice is still one click from a name
 * that works. Counting from two rather than one because `harbour-1`
 * reads as the first of a series that does not exist.
 *
 * Deliberately not a check against their repositories: the list is not
 * always loaded where this form opens, and a suggestion that is also
 * taken costs one more click rather than a wrong answer.
 */
export function nextRepoName(name: string): string {
  const trimmed = name.trim()
  const numbered = /^(.+)-(\d+)$/.exec(trimmed)
  if (!numbered) return `${trimmed}-2`
  return `${numbered[1]}-${Number(numbered[2]) + 1}`
}
