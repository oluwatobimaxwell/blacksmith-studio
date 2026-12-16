import type { TaskPrFile } from '@blacksmith/api'

/** The one changed file at `path`, or every one when no path is given. */
export function filesAt(files: TaskPrFile[], path: string | null | undefined): TaskPrFile[] {
  return path ? files.filter((file) => file.path === path) : files
}
