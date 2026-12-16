/** How fast an article is read, in words a minute. */
const WORDS_PER_MINUTE = 220

/** How many minutes a piece of writing takes to read, never less than one. */
export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}
