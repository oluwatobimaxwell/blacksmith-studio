export interface MatchSegment {
  text: string
  isMatch: boolean
}

/** A matched line in pieces, the parts the search found marked. A pattern the browser cannot read leaves the line
 *  whole: the server found it, so nothing is lost but the mark. */
export function matchSegments(
  text: string,
  query: string,
  { matchCase, regex }: { matchCase: boolean; regex: boolean },
): MatchSegment[] {
  const source = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let pattern: RegExp
  try {
    pattern = new RegExp(source, matchCase ? 'g' : 'gi')
  } catch {
    return [{ text, isMatch: false }]
  }
  const segments: MatchSegment[] = []
  let at = 0
  for (const found of text.matchAll(pattern)) {
    const start = found.index ?? 0
    if (!found[0]) continue
    if (start > at) segments.push({ text: text.slice(at, start), isMatch: false })
    segments.push({ text: found[0], isMatch: true })
    at = start + found[0].length
  }
  if (at < text.length) segments.push({ text: text.slice(at), isMatch: false })
  return segments.length > 0 ? segments : [{ text, isMatch: false }]
}
