const NUMBERED = /(?:^|\s)\d+[.)]\s+/

/**
 * A test case's steps, one per entry. The QA engineer writes them numbered,
 * sometimes one to a line and sometimes run together on one: "1. Open it.
 * 2. Save." Unnumbered text is one step per line.
 */
export function qaSteps(text: string): string[] {
  const source = text.trim()
  if (!source) return []
  const parts = NUMBERED.test(source) ? source.split(NUMBERED) : source.split('\n')
  return parts.map((part) => part.trim()).filter(Boolean)
}
