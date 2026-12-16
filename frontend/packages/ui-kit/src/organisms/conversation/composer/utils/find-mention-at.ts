/**
 * Walk left from `caret` looking for the start of an `@<token>` that
 * the caret sits inside or immediately after. Returns the `@` position
 * + the query string between `@` and the caret, or `null` when there's
 * no live mention at this position (caret in plain text, mid-word, or
 * the `@` is preceded by a non-boundary character).
 */
export function findMentionAt(text: string, caret: number): { start: number; query: string } | null {
  if (caret <= 0) return null
  let i = caret - 1
  while (i >= 0) {
    const ch = text[i] ?? ''
    if (ch === '@') {
      const before = i > 0 ? (text[i - 1] ?? '') : ''
      if (before && !/[\s({[]/.test(before)) return null
      return { start: i, query: text.slice(i + 1, caret) }
    }
    if (!/[A-Za-z0-9_]/.test(ch)) return null
    i -= 1
  }
  return null
}
