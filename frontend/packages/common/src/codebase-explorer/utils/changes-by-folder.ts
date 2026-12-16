import type { TaskPrFile } from '@blacksmith/api'

/** Every folder that holds a changed file, at any depth, with the changed files inside it. One pass over the
 *  changes, so a tree of any size looks its folders up rather than searching the changes for each. */
export function changesByFolder(
  changes: ReadonlyMap<string, TaskPrFile> | undefined,
): ReadonlyMap<string, TaskPrFile[]> {
  const byFolder = new Map<string, TaskPrFile[]>()
  for (const change of changes?.values() ?? []) {
    const parts = change.path.split('/').slice(0, -1)
    for (let depth = 1; depth <= parts.length; depth += 1) {
      const folder = parts.slice(0, depth).join('/')
      byFolder.set(folder, [...(byFolder.get(folder) ?? []), change])
    }
  }
  return byFolder
}
