const MENTION_PATTERN = /@([a-z][a-z0-9_]*)/gi

export function extractMention(text: string, knownSlugs: ReadonlySet<string>): string | undefined {
  if (knownSlugs.size === 0) return undefined
  MENTION_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = MENTION_PATTERN.exec(text)) !== null) {
    const captured = match[1]
    if (!captured) continue
    const slug = captured.toLowerCase()
    if (knownSlugs.has(slug)) return slug
  }
  return undefined
}
