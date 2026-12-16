/** A path as its file name and the folder it sits in; the folder is empty at the repository root. */
export function splitPath(path: string): { name: string; folder: string } {
  const at = path.lastIndexOf('/')
  return at === -1 ? { name: path, folder: '' } : { name: path.slice(at + 1), folder: path.slice(0, at) }
}
