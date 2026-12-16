/**
 * First readable sentence or two of a sprint brief, for the collapsed
 * state of the brief panel.
 *
 * Real briefs run 2,800–4,200 characters, and on a running sprint the
 * panel is collapsed by default — so the card rendered as a heading, a
 * button and a divider around nothing at all. A preview costs three
 * lines and turns an empty shell into something worth having on the
 * page.
 *
 * Markdown is flattened rather than rendered: headings, emphasis and
 * list bullets all become plain text, because a fragment of formatted
 * markdown cut mid-document reads as broken formatting.
 */
export function summariseBrief(brief: string, maxChars = 220): string {
  const flattened = brief
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Whole heading lines go, not just their hashes. Stripping the
    // marker alone glued the label to the sentence under it and the
    // preview opened "Why this sprint Prospective students currently…".
    .replace(/^\s{0,3}#{1,6}\s+.*$/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/([*_])(?=\S)([^*_]*)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim()

  if (flattened.length <= maxChars) return flattened

  const clipped = flattened.slice(0, maxChars)
  const lastBreak = Math.max(clipped.lastIndexOf('. '), clipped.lastIndexOf(' '))
  const cut = lastBreak > maxChars * 0.5 ? clipped.slice(0, lastBreak) : clipped
  return `${cut.replace(/[.,;:\s]+$/, '')}…`
}
