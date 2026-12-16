/** The draft with a `\` just typed taken out, where it starts a word: at the start of the box or after a space, so a
 *  path or an escape being written is left alone. Null when the change was anything else. */
export function withoutTypedBackslash(previous: string, next: string): string | null {
  if (next.length !== previous.length + 1) return null
  let at = 0
  while (at < previous.length && previous[at] === next[at]) at += 1
  if (next[at] !== '\\') return null
  const without = next.slice(0, at) + next.slice(at + 1)
  if (without !== previous) return null
  const before = next[at - 1]
  return before === undefined || /\s/.test(before) ? without : null
}
