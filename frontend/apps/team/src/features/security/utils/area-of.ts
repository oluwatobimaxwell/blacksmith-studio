/** The top folder a path is in, the map's area for it: empty for a file at the repository's root. */
export function areaOf(path: string): string {
  return path.includes('/') ? path.slice(0, path.indexOf('/')) : ''
}
