import type { RowHit } from '../types'

/**
 * Emphasis is driven by the terms the ranker reports it matched, not
 * by splitting the query. On a semantic hit those two disagree
 * completely — highlighting the query there would underline words the
 * ranker never looked at and claim a match that did not happen.
 */

export interface TextSegment {
  text: string
  isMatch: boolean
}

export function segmentMatches(text: string, terms: string[] | undefined): TextSegment[] {
  const usable = (terms ?? []).filter((term) => term.length > 1)
  if (!usable.length) return [{ text, isMatch: false }]

  const pattern = new RegExp(`(${usable.map(escapeRegex).join('|')})`, 'ig')
  return text
    .split(pattern)
    .filter((part) => part !== '')
    .map((part) => ({
      text: part,
      isMatch: usable.some((term) => term.toLowerCase() === part.toLowerCase()),
    }))
}

/**
 * Recentre a long body on the first match so the emphasised words are
 * visible in a single-line snippet instead of clipped off the end.
 */
export function focusSnippet(text: string, terms: string[] | undefined, radius = 90): string {
  const first = (terms ?? []).find((term) => term.length > 1)
  if (!first) return text
  const at = text.toLowerCase().indexOf(first.toLowerCase())
  if (at < radius) return text
  const start = text.indexOf(' ', at - radius) + 1
  return `…${text.slice(start)}`
}

/** The hit's snippet, centred on a match, when it holds a matched word its title does not; '' otherwise. */
export function matchLine(hit: RowHit): string {
  const title = hit.title.toLowerCase()
  const snippet = (hit.snippet ?? '').toLowerCase()
  const terms = (hit.matchedTerms ?? []).filter(
    (term) => snippet.includes(term.toLowerCase()) && !title.includes(term.toLowerCase()),
  )
  return terms.length ? focusSnippet(hit.snippet ?? '', terms) : ''
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
