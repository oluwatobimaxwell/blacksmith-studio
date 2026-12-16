import type { TaskPrFile } from '@blacksmith/api'

/** A changed file from its patch, its counts read off the patch. */
export function changedFile(path: string, status: 'added' | 'modified', patch: string): TaskPrFile {
  const lines = patch.split('\n')
  return {
    path,
    status,
    additions: lines.filter((line) => line.startsWith('+')).length,
    deletions: lines.filter((line) => line.startsWith('-')).length,
    patch,
    sha: `sha-${path}`,
  }
}
