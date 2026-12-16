/** A name inside a folder, as a path from the repository root. */
export function joinPath(path: string, name: string): string {
  return path ? `${path}/${name}` : name
}
