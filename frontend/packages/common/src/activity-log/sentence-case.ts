/** The line with its first letter raised: steps are written in lower case, to sit inside a sentence. */
export function sentenceCase(line: string): string {
  return line.charAt(0).toUpperCase() + line.slice(1)
}
