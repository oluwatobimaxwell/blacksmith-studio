/** Where a section's top sits, measured from the top of the scrolling area. */
export interface SectionTop {
  id: string
  top: number
}

/** The section being read: the last one whose top has passed `offset`, or the last one of all once the document is
 *  scrolled to its end, since a short closing section may never reach the line. */
export function activeSection(tops: SectionTop[], offset: number, atBottom: boolean): string | null {
  const ordered = [...tops].sort((a, b) => a.top - b.top)
  if (ordered.length === 0) return null
  if (atBottom) return ordered[ordered.length - 1]!.id
  return ordered.reduce((active, section) => (section.top <= offset ? section.id : active), ordered[0]!.id)
}
