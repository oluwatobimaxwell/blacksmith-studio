import type { TaskPrFile } from '@blacksmith/api'

/** The pull request's copy of a file an agent named, however much of its path it gave. */
export function findPrFile(files: readonly TaskPrFile[], path: string | null | undefined): TaskPrFile | null {
  if (!path) return null
  const wanted = path.replace(/^\.?\//, '')
  return (
    files.find(
      (file) => file.path === wanted || file.path.endsWith(`/${wanted}`) || wanted.endsWith(`/${file.path}`),
    ) ?? null
  )
}
