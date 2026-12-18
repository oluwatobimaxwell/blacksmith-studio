/** A file's name split at its last dot: `writing-block.md` is `writing-block` and `MD`. A name with no dot, or only a
 *  leading one, has no extension. */
export function fileNameParts(name: string): { stem: string; extension: string } {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return { stem: name, extension: '' }
  return { stem: name.slice(0, dot), extension: name.slice(dot + 1).toUpperCase() }
}
