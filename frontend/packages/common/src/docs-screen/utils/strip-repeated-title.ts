/**
 * Drop the body's opening heading when it only repeats the title.
 *
 * Documents written as markdown files start `# Their Own Title`,
 * which is right in a file and wrong on a page that has already put
 * that title in a heading, with an eyebrow above it and a summary
 * below. The reader gets the same words twice, thirty pixels apart.
 *
 * Only an exact match goes, compared loosely enough to survive
 * punctuation and case but not loosely enough to eat a first section
 * that happens to start similarly. Anything else is left alone: a
 * body whose first heading says something new is saying something.
 */
export function stripRepeatedTitle(body: string, title: string): string {
  const lines = body.split('\n')
  const firstIndex = lines.findIndex((line) => line.trim() !== '')
  const first = lines[firstIndex]
  if (first === undefined) return body

  const heading = /^#\s+(.*)$/.exec(first.trim())
  if (!heading?.[1]) return body
  if (normalize(heading[1]) !== normalize(title)) return body

  return lines
    .slice(firstIndex + 1)
    .join('\n')
    .replace(/^\s*\n/, '')
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
