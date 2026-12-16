/** A post's Markdown cut where its first heading starts: the opening before it, and the rest. */
export function splitPostIntro(markdown: string): { intro: string; rest: string } {
  const at = markdown.search(/^## /m)
  if (at < 0) return { intro: markdown, rest: '' }
  return { intro: markdown.slice(0, at), rest: markdown.slice(at) }
}
