/** How much of the text after the caret a picked item also replaces: up to and including `closesWith` when it comes
 *  before any space, so the rest of what was begun goes; nothing otherwise. */
export function mentionClosing(rest: string, closesWith: string | undefined): number {
  if (!closesWith) return 0
  const at = rest.indexOf(closesWith)
  return at >= 0 && !/\s/.test(rest.slice(0, at)) ? at + closesWith.length : 0
}
